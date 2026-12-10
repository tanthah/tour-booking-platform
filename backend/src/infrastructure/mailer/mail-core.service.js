const mongoose = require('mongoose');
const resendClient = require('./resend.client');
const EmailDeliveryLog = require('./models/email-delivery-log.model');
const EmailSuppression = require('./models/email-suppression.model');
const { getMailPolicyConfig } = require('../../config/mail.config');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Làm sạch tiêu đề email: chỉ loại bỏ ký tự xuống dòng `\r\n` chống header injection, KHÔNG escapeHtml.
 */
const sanitizeSubject = (subject = '') =>
  String(subject || '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, 280);

const isValidEmailAddress = (email) =>
  typeof email === 'string' && EMAIL_REGEX.test(email.trim());

/**
 * Tính mốc 00:00:00 hôm nay theo múi giờ Việt Nam (`Asia/Ho_Chi_Minh`, UTC+7) quy đổi về Date UTC.
 */
const getVietnamDayStart = (now = new Date()) => {
  const vnOffsetMs = 7 * 60 * 60 * 1000;
  const shifted = new Date(now.getTime() + vnOffsetMs);
  shifted.setUTCHours(0, 0, 0, 0);
  return new Date(shifted.getTime() - vnOffsetMs);
};

const isDbConnected = () => mongoose.connection.readyState === 1;

/**
 * Kiểm tra trạng thái hạn mức gửi email trong ngày từ sổ cái `EmailDeliveryLog`.
 */
const getDailyQuotaStatus = async (now = new Date()) => {
  const policy = getMailPolicyConfig();
  let sentToday = 0;
  let bulkSentToday = 0;
  let transactionalSentToday = 0;

  if (isDbConnected()) {
    const dayStart = getVietnamDayStart(now);
    const agg = await EmailDeliveryLog.aggregate([
      {
        $match: {
          status: 'SENT',
          sentAt: { $gte: dayStart },
        },
      },
      {
        $group: {
          _id: '$priority',
          count: { $sum: 1 },
        },
      },
    ]);

    for (const row of agg) {
      if (row._id === 'bulk') bulkSentToday += row.count;
      else transactionalSentToday += row.count;
      sentToday += row.count;
    }
  }

  const remainingDaily = Math.max(0, policy.dailyLimit - sentToday);
  const availableBeforeReserve = Math.max(0, remainingDaily - policy.reservedForTransactional);
  const remainingBulkByCap = Math.max(0, policy.bulkDailyCap - bulkSentToday);
  const remainingBulk = Math.min(availableBeforeReserve, remainingBulkByCap);

  return {
    dailyLimit: policy.dailyLimit,
    bulkDailyCap: policy.bulkDailyCap,
    reservedForTransactional: policy.reservedForTransactional,
    maxRecipientsPerCampaign: policy.maxRecipientsPerCampaign,
    bulkRequiresPermissionAbove: policy.bulkRequiresPermissionAbove,
    sentToday,
    bulkSentToday,
    transactionalSentToday,
    remainingDaily,
    remainingBulk,
    canSendBulk: remainingBulk > 0,
  };
};

/**
 * Kiểm tra danh sách email bị chặn trong `EmailSuppression`.
 */
const getSuppressedEmailSet = async (emails = []) => {
  if (!isDbConnected() || !Array.isArray(emails) || emails.length === 0) {
    return new Set();
  }
  const normalized = Array.from(
    new Set(emails.map((e) => String(e || '').trim().toLowerCase()).filter(Boolean))
  );
  if (normalized.length === 0) return new Set();
  const docs = await EmailSuppression.find({ email: { $in: normalized } })
    .select('email')
    .lean();
  return new Set(docs.map((d) => d.email));
};

const normalizeSendOptions = (toOrOptions, legacySubject, legacyHtml) => {
  if (toOrOptions && typeof toOrOptions === 'object' && !Array.isArray(toOrOptions)) {
    return {
      mode: 'auto',
      priority: 'transactional',
      ...toOrOptions,
    };
  }
  return {
    to: toOrOptions,
    subject: legacySubject,
    html: legacyHtml,
    mode: 'auto',
    priority: 'transactional',
  };
};

/**
 * Cửa gửi email DUY NHẤT của toàn hệ thống TourGo.
 * - Hỗ trợ 2 làn ưu tiên: `transactional` (OTP, đơn hàng, hoàn tiền) và `bulk` (chiến dịch Composer).
 * - Ghi sổ cái `EmailDeliveryLog` (không lưu nội dung HTML/OTP).
 * - Áp dụng Quota Guard & EmailSuppression cho làn `bulk`; làn `transactional` không bao giờ bị bulk chặn.
 */
const sendMail = async (toOrOptions, legacySubject, legacyHtml) => {
  const opts = normalizeSendOptions(toOrOptions, legacySubject, legacyHtml);
  const recipientEmail = String(opts.to || '').trim().toLowerCase();
  const cleanSubject = sanitizeSubject(opts.subject);
  const priority = opts.priority === 'bulk' ? 'bulk' : 'transactional';
  const mode = ['auto', 'manual_bulk', 'test'].includes(opts.mode) ? opts.mode : 'auto';

  if (!isValidEmailAddress(recipientEmail)) {
    const err = new Error(`Địa chỉ email người nhận không hợp lệ: "${opts.to || ''}"`);
    err.statusCode = 400;
    err.errorType = 'permanent';
    throw err;
  }

  // Làn bulk: kiểm tra danh sách chặn và hạn mức ngày (dành riêng quota cho transactional)
  if (priority === 'bulk') {
    const suppressed = await getSuppressedEmailSet([recipientEmail]);
    if (suppressed.has(recipientEmail)) {
      if (isDbConnected() && !opts.existingLogId) {
        await EmailDeliveryLog.create({
          mode,
          priority,
          campaignId: opts.campaignId || null,
          eventType: opts.eventType || null,
          eventKey: opts.eventKey || null,
          recipientEmail,
          recipientName: opts.recipientName || '',
          recipientRef: opts.recipientRef || null,
          subject: cleanSubject || '(Không tiêu đề)',
          status: 'SKIPPED',
          errorMessage: 'Địa chỉ nằm trong danh sách chặn (EmailSuppression)',
          errorType: 'permanent',
        }).catch(() => {});
      }
      return { skipped: true, reason: 'SUPPRESSED', messageId: null, id: null };
    }

    const quota = await getDailyQuotaStatus();
    if (!quota.canSendBulk) {
      const err = new Error(
        'Đã chạm trần hạn mức gửi email hàng loạt trong ngày (đã giữ lại hạn mức riêng cho email giao dịch/OTP).'
      );
      err.code = 'MAIL_QUOTA_EXCEEDED';
      err.statusCode = 429;
      err.errorType = 'transient';
      throw err;
    }
  }

  let logDoc = null;
  if (isDbConnected() && !opts.skipLog) {
    try {
      if (opts.existingLogId) {
        logDoc = await EmailDeliveryLog.findById(opts.existingLogId);
      } else {
        logDoc = await EmailDeliveryLog.create({
          mode,
          priority,
          campaignId: opts.campaignId || null,
          eventType: opts.eventType || null,
          eventKey: opts.eventKey || null,
          recipientEmail,
          recipientName: opts.recipientName || '',
          recipientRef: opts.recipientRef || null,
          subject: cleanSubject || '(Không tiêu đề)',
          status: 'SENDING',
          attempts: 1,
          lastAttemptAt: new Date(),
        });
      }
    } catch (logErr) {
      console.error('[MailCore] Không thể khởi tạo EmailDeliveryLog:', logErr.message);
    }
  }

  try {
    const result = await resendClient.sendRawEmail({
      to: recipientEmail,
      subject: cleanSubject,
      html: opts.html,
      text: opts.text,
      replyTo: opts.replyTo,
      headers: opts.headers,
      tags: opts.tags,
      idempotencyKey: opts.idempotencyKey,
      maxRetries: priority === 'transactional' ? 2 : 1,
    });

    if (logDoc) {
      logDoc.status = 'SENT';
      logDoc.providerMessageId = result?.messageId || null;
      logDoc.sentAt = new Date();
      logDoc.errorMessage = null;
      logDoc.errorType = null;
      await logDoc.save().catch(() => {});
    }

    return result;
  } catch (error) {
    const errorType = error.errorType || resendClient.classifyResendError(error);
    if (logDoc) {
      logDoc.status = 'FAILED';
      logDoc.errorMessage = String(error.message || 'Gửi email thất bại').slice(0, 1000);
      logDoc.errorType = errorType;
      await logDoc.save().catch(() => {});
    }
    throw error;
  }
};

/**
 * Gửi theo lô làn `bulk` qua Resend Batch API (validate toàn bộ trước khi gửi để tránh 1 email sai làm hỏng cả lô).
 * Trả về mảng kết quả tương ứng từng item: `{ index, status: 'SENT'|'FAILED'|'SKIPPED', messageId?, errorMessage?, errorType? }`.
 */
const sendBatchBulk = async (entries = [], { idempotencyKey } = {}) => {
  if (!Array.isArray(entries) || entries.length === 0) return [];

  const results = new Array(entries.length);
  const suppressedSet = await getSuppressedEmailSet(entries.map((e) => e.to));
  const validItems = [];

  entries.forEach((entry, index) => {
    const email = String(entry.to || '').trim().toLowerCase();
    if (!isValidEmailAddress(email)) {
      results[index] = {
        index,
        status: 'FAILED',
        errorMessage: 'Địa chỉ email không đúng định dạng',
        errorType: 'permanent',
      };
      return;
    }
    if (suppressedSet.has(email)) {
      results[index] = {
        index,
        status: 'SKIPPED',
        errorMessage: 'Địa chỉ nằm trong danh sách chặn (EmailSuppression)',
        errorType: 'permanent',
      };
      return;
    }
    validItems.push({
      index,
      payload: {
        to: email,
        subject: sanitizeSubject(entry.subject),
        html: entry.html,
        text: entry.text,
        replyTo: entry.replyTo,
        headers: entry.headers,
        tags: entry.tags,
      },
    });
  });

  if (validItems.length === 0) return results;

  try {
    const batchRes = await resendClient.sendBatchEmails(
      validItems.map((v) => v.payload),
      { idempotencyKey, batchValidation: 'permissive' }
    );

    const dataList = Array.isArray(batchRes.data) ? batchRes.data : [];
    const errorMap = new Map();
    if (Array.isArray(batchRes.errors)) {
      for (const errItem of batchRes.errors) {
        if (typeof errItem?.index === 'number') {
          errorMap.set(errItem.index, errItem.message || 'Gửi thất bại trong lô');
        }
      }
    }

    // Với permissive mode, Resend trả `data` cho các item thành công và `errors` theo index
    let dataCursor = 0;
    validItems.forEach((item, validIdx) => {
      if (errorMap.has(validIdx)) {
        results[item.index] = {
          index: item.index,
          status: 'FAILED',
          errorMessage: errorMap.get(validIdx),
          errorType: 'permanent',
        };
      } else {
        const sentItem = dataList[dataCursor] || dataList[validIdx] || null;
        dataCursor += 1;
        results[item.index] = {
          index: item.index,
          status: 'SENT',
          messageId: sentItem?.id || null,
        };
      }
    });
  } catch (batchErr) {
    const errorType = batchErr.errorType || resendClient.classifyResendError(batchErr);
    // Nếu lỗi cả lô là permanent (VD: 1 email làm lỗi strict), fallback gửi từng email một có khoảng nghỉ ngắn
    if (errorType === 'permanent' && validItems.length > 1) {
      for (const item of validItems) {
        try {
          const singleRes = await resendClient.sendRawEmail({
            ...item.payload,
            idempotencyKey: idempotencyKey ? `${idempotencyKey}-${item.index}` : undefined,
            maxRetries: 1,
          });
          results[item.index] = {
            index: item.index,
            status: 'SENT',
            messageId: singleRes?.messageId || null,
          };
        } catch (singleErr) {
          results[item.index] = {
            index: item.index,
            status: 'FAILED',
            errorMessage: String(singleErr.message || 'Gửi email thất bại').slice(0, 1000),
            errorType: singleErr.errorType || resendClient.classifyResendError(singleErr),
          };
        }
      }
    } else {
      for (const item of validItems) {
        results[item.index] = {
          index: item.index,
          status: 'FAILED',
          errorMessage: String(batchErr.message || 'Gửi batch email thất bại').slice(0, 1000),
          errorType,
        };
      }
    }
  }

  return results;
};

module.exports = {
  sanitizeSubject,
  isValidEmailAddress,
  getVietnamDayStart,
  getDailyQuotaStatus,
  getSuppressedEmailSet,
  sendMail,
  sendBatchBulk,
};
