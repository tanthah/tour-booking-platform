const mongoose = require('mongoose');
const { EmailCampaign } = require('../models/emailCampaign.model');
const EmailDeliveryLog = require('../../../infrastructure/mailer/models/email-delivery-log.model');
const mailCore = require('../../../infrastructure/mailer/mail-core.service');
const { getMailPolicyConfig } = require('../../../config/mail.config');
const { getBrandSettings } = require('../../../infrastructure/mailer/email-brand.helper');
const {
  renderEmailLayout,
  sanitizeHref,
  escapeHtml,
} = require('../../../infrastructure/mailer/templates/email-layout.template');
const {
  validateMergeTags,
  interpolatePlainText,
  renderSafeEmailMarkdown,
} = require('./email-markdown.service');
const { resolveRecipients } = require('./email-recipient.service');
const permissionService = require('../../rbac/services/permission.service');
const auditLogService = require('../../audit/services/auditLog.service');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');

const ALLOWED_THEME_COLORS = ['#ea580c', '#0284c7', '#d97706', '#dc2626', '#2563eb', '#475569'];

const createHttpError = (statusCode, message, code = null) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  if (code) err.code = code;
  return err;
};

const normalizeThemeColor = (color) =>
  ALLOWED_THEME_COLORS.includes(color) ? color : '#ea580c';

const getDefaultSampleVariables = (sourceType, custom = {}) => {
  const base =
    sourceType === 'departure_filter'
      ? {
          fullName: 'Nguyễn Minh Anh',
          orderCode: 'TG-20260418-001',
          tourName: 'Khám phá Đà Nẵng – Hội An 3N2Đ',
          departureDate: '25/05/2026',
          meetingPoint: 'Sân bay Nội Bài – Cổng T1',
        }
      : {
          fullName: 'Nguyễn Minh Anh',
        };
  return { ...base, ...(custom && typeof custom === 'object' ? custom : {}) };
};

/**
 * Render hoàn chỉnh 1 email chiến dịch từ subject + Markdown body + biến cá nhân hóa + khung thương hiệu TourGo.
 */
function buildCampaignRenderedEmail({
  subject = '',
  bodySource = '',
  themeColor = '#ea580c',
  ctaLabel = '',
  ctaUrl = '',
  variables = {},
  brand = null,
  unsubscribeUrl = '',
}) {
  const safeColor = normalizeThemeColor(themeColor);
  const renderedSubject = mailCore.sanitizeSubject(interpolatePlainText(subject, variables));
  const markdownRendered = renderSafeEmailMarkdown(bodySource, variables);

  const blocks = [
    {
      type: 'richText',
      html: markdownRendered.html,
      text: markdownRendered.text,
    },
  ];

  const cleanCtaLabel = String(ctaLabel || '').trim();
  const safeCtaUrl = sanitizeHref(ctaUrl);
  if (cleanCtaLabel && safeCtaUrl) {
    blocks.push({
      type: 'cta',
      label: cleanCtaLabel,
      url: safeCtaUrl,
    });
  }

  const safeUnsubscribeUrl = sanitizeHref(unsubscribeUrl);
  if (safeUnsubscribeUrl) {
    blocks.push({
      type: 'richText',
      html: `<p style="margin:12px 0 0;font-size:12px;color:#64748b;">Bạn nhận được email này vì đã đăng ký nhận tin khuyến mãi từ TourGo. Nếu không muốn tiếp tục nhận bản tin, bạn có thể <a href="${escapeHtml(safeUnsubscribeUrl)}" style="color:#ea580c;text-decoration:underline;">hủy đăng ký tại đây</a>.</p>`,
      text: `Hủy đăng ký nhận bản tin: ${safeUnsubscribeUrl}`,
    });
  }

  const layout = renderEmailLayout({
    title: renderedSubject || 'Thông báo từ TourGo',
    badge: 'Thông báo từ TourGo',
    hideGreeting: true,
    themeColor: safeColor,
    blocks,
    preheader: renderedSubject || 'Thông báo mới từ TourGo',
    footerContact: brand,
  });

  return {
    subject: renderedSubject,
    html: layout.html,
    text: layout.text,
    bodyHtml: markdownRendered.html,
    bodyText: markdownRendered.text,
  };
}

function assertValidContent({ subject, bodySource, sourceType, ctaLabel, ctaUrl, replyTo }) {
  const subjectCheck = validateMergeTags(subject, sourceType);
  if (!subjectCheck.valid) {
    throw createHttpError(
      400,
      `Tiêu đề chứa biến không hợp lệ cho nguồn người nhận hiện tại: ${subjectCheck.unknownTags.join(', ')}`
    );
  }
  const bodyCheck = validateMergeTags(bodySource, sourceType);
  if (!bodyCheck.valid) {
    throw createHttpError(
      400,
      `Nội dung chứa biến không hợp lệ cho nguồn người nhận hiện tại: ${bodyCheck.unknownTags.join(', ')}`
    );
  }

  const cleanCtaLabel = String(ctaLabel || '').trim();
  const cleanCtaUrl = String(ctaUrl || '').trim();
  if ((cleanCtaLabel && !cleanCtaUrl) || (!cleanCtaLabel && cleanCtaUrl)) {
    throw createHttpError(400, 'Vui lòng nhập đầy đủ cả nhãn nút và đường dẫn CTA (hoặc để trống cả hai).');
  }
  if (cleanCtaUrl && !sanitizeHref(cleanCtaUrl)) {
    throw createHttpError(400, 'Đường dẫn CTA không hợp lệ (chỉ chấp nhận https://, mailto:, tel:).');
  }

  const cleanReplyTo = String(replyTo || '').trim();
  if (cleanReplyTo && !mailCore.isValidEmailAddress(cleanReplyTo)) {
    throw createHttpError(400, 'Địa chỉ email Reply-To không đúng định dạng.');
  }

  return {
    usedTags: Array.from(new Set([...subjectCheck.usedTags, ...bodyCheck.usedTags])),
    allowedTags: bodyCheck.allowedTags,
  };
}

async function previewRecipients({
  sourceType = 'manual',
  manualEmails = '',
  filterCriteria = {},
  excludedRefs = [],
  selectionMode = 'all',
  selectedRefs = [],
  onlySelected = false,
  page = 1,
  limit = 20,
} = {}) {
  const result = await resolveRecipients({
    sourceType,
    manualEmails,
    filterCriteria,
    excludedRefs,
    selectionMode,
    selectedRefs,
    includeExcluded: !onlySelected,
    respectSearchForSelected: Boolean(onlySelected),
  });

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
  const start = (pageNum - 1) * limitNum;
  const pagedItems = result.items.slice(start, start + limitNum);
  const listTotal = result.items.length;

  return {
    total: result.total,
    totalMatched: result.totalMatched,
    excludedCount: result.excludedCount,
    suppressedCount: result.suppressedCount,
    invalidCount: result.invalidCount,
    invalidEntries: result.invalidEntries,
    items: pagedItems,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total: listTotal,
      totalPages: Math.max(1, Math.ceil(listTotal / limitNum)),
    },
  };
}

async function previewRender({
  sourceType = 'manual',
  subject = '',
  bodySource = '',
  themeColor = '#ea580c',
  ctaLabel = '',
  ctaUrl = '',
  sampleVariables = {},
} = {}) {
  const tagInfo = assertValidContent({
    subject,
    bodySource,
    sourceType,
    ctaLabel,
    ctaUrl,
  });

  const brand = await getBrandSettings();
  const variables = getDefaultSampleVariables(sourceType, sampleVariables);
  const rendered = buildCampaignRenderedEmail({
    subject,
    bodySource,
    themeColor,
    ctaLabel,
    ctaUrl,
    variables,
    brand,
  });

  return {
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
    usedTags: tagInfo.usedTags,
    allowedTags: tagInfo.allowedTags,
  };
}

async function sendTestEmail({ actor, payload, ip = '', userAgent = '' }) {
  const {
    testEmail,
    sourceType = 'manual',
    subject = '',
    bodySource = '',
    themeColor = '#ea580c',
    ctaLabel = '',
    ctaUrl = '',
    replyTo = '',
    sampleVariables = {},
  } = payload || {};

  const targetEmail = String(testEmail || actor?.email || '').trim().toLowerCase();
  if (!mailCore.isValidEmailAddress(targetEmail)) {
    throw createHttpError(400, 'Địa chỉ email nhận bản thử không hợp lệ.');
  }

  assertValidContent({ subject, bodySource, sourceType, ctaLabel, ctaUrl, replyTo });

  const brand = await getBrandSettings();
  const variables = getDefaultSampleVariables(sourceType, {
    fullName: actor?.full_name || 'Nguyễn Minh Anh',
    ...sampleVariables,
  });

  const rendered = buildCampaignRenderedEmail({
    subject,
    bodySource,
    themeColor,
    ctaLabel,
    ctaUrl,
    variables,
    brand,
  });

  const testSubject = `[TEST] ${rendered.subject || 'Xem thử email TourGo'}`;
  const sendRes = await mailCore.sendMail({
    to: targetEmail,
    subject: testSubject,
    html: rendered.html,
    text: rendered.text,
    replyTo: String(replyTo || '').trim() || undefined,
    mode: 'test',
    priority: 'transactional',
    eventType: 'ADMIN_EMAIL_TEST',
    recipientName: actor?.full_name || '',
  });

  await auditLogService.log({
    actor_user_id: actor._id,
    action: 'EMAIL_SEND_TEST',
    resource: 'EmailCampaign',
    new_value: {
      test_email: targetEmail,
      subject: testSubject,
      source_type: sourceType,
    },
    reason: 'Gửi email xem thử từ trình soạn thảo quản trị',
    ip_address: ip,
    user_agent: userAgent,
  });

  return {
    sentTo: targetEmail,
    subject: testSubject,
    messageId: sendRes?.messageId || sendRes?.id || null,
  };
}

async function createCampaign({ actor, payload, ip = '', userAgent = '' }) {
  const {
    title,
    sourceType = 'manual',
    manualEmails = '',
    filterCriteria = {},
    excludedRefs = [],
    selectionMode = 'all',
    selectedRefs = [],
    subject = '',
    bodySource = '',
    themeColor = '#ea580c',
    ctaLabel = '',
    ctaUrl = '',
    replyTo = '',
    idempotencyKey = '',
  } = payload || {};

  const normalizedSelectionMode = selectionMode === 'selected' ? 'selected' : 'all';
  const normalizedSelectedRefs = Array.isArray(selectedRefs)
    ? Array.from(
        new Set(selectedRefs.map((r) => String(r || '').trim().toLowerCase()).filter(Boolean))
      )
    : [];

  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) {
    throw createHttpError(400, 'Tên chiến dịch là bắt buộc.');
  }
  if (!String(subject || '').trim()) {
    throw createHttpError(400, 'Tiêu đề email là bắt buộc.');
  }
  if (!String(bodySource || '').trim()) {
    throw createHttpError(400, 'Nội dung email là bắt buộc.');
  }

  assertValidContent({ subject, bodySource, sourceType, ctaLabel, ctaUrl, replyTo });

  const cleanIdempotencyKey = String(idempotencyKey || '').trim();
  if (cleanIdempotencyKey) {
    const existing = await EmailCampaign.findOne({
      createdBy: actor._id,
      idempotencyKey: cleanIdempotencyKey,
    }).lean();
    if (existing) {
      return {
        campaign: existing,
        duplicate: true,
        quota: await mailCore.getDailyQuotaStatus(),
      };
    }
  }

  // Server tự chạy lại bộ lọc người nhận để chống giả mạo danh sách từ frontend
  const resolved = await resolveRecipients({
    sourceType,
    manualEmails,
    filterCriteria,
    excludedRefs,
    selectionMode: normalizedSelectionMode,
    selectedRefs: normalizedSelectedRefs,
    includeExcluded: false,
    respectSearchForSelected: false,
  });

  if (resolved.total === 0) {
    throw createHttpError(
      400,
      'Không có người nhận hợp lệ nào sau khi lọc trùng, loại trừ và kiểm tra danh sách chặn.'
    );
  }

  const policy = getMailPolicyConfig();
  if (resolved.total > policy.maxRecipientsPerCampaign) {
    throw createHttpError(
      400,
      `Một chiến dịch chỉ cho phép tối đa ${policy.maxRecipientsPerCampaign} người nhận (hiện tại: ${resolved.total}).`
    );
  }

  // Ngưỡng gửi hàng loạt đòi hỏi quyền HEAD_ONLY opt-in `email.send_bulk`
  if (resolved.total > policy.bulkRequiresPermissionAbove) {
    const hasBulkPermission = await permissionService.hasPermission(actor, [
      PERMISSIONS.EMAIL_SEND_BULK,
    ]);
    if (!hasBulkPermission) {
      throw createHttpError(
        403,
        `Chiến dịch trên ${policy.bulkRequiresPermissionAbove} người nhận yêu cầu quyền gửi hàng loạt (email.send_bulk).`,
        'PERMISSION_DENIED'
      );
    }
  }

  const quota = await mailCore.getDailyQuotaStatus();
  if (!quota.canSendBulk) {
    throw createHttpError(
      429,
      'Đã chạm trần hạn mức gửi chiến dịch trong ngày (hệ thống giữ lại hạn mức riêng cho email giao dịch/OTP). Vui lòng thử lại vào ngày mai.',
      'MAIL_QUOTA_EXCEEDED'
    );
  }

  const baseRendered = renderSafeEmailMarkdown(bodySource, {});

  const campaign = await EmailCampaign.create({
    title: cleanTitle,
    category: 'operational',
    subject: mailCore.sanitizeSubject(subject),
    bodySource: String(bodySource),
    bodyHtml: baseRendered.html,
    bodyText: baseRendered.text,
    themeColor: normalizeThemeColor(themeColor),
    ctaLabel: String(ctaLabel || '').trim(),
    ctaUrl: sanitizeHref(ctaUrl) || '',
    replyTo: String(replyTo || '').trim(),
    sourceType,
    filterCriteria:
      sourceType === 'departure_filter'
        ? {
            tourId: filterCriteria?.tourId || null,
            departureId: filterCriteria?.departureId || null,
            orderStatuses: Array.isArray(filterCriteria?.orderStatuses)
              ? filterCriteria.orderStatuses
              : [],
            selectionMode: normalizedSelectionMode,
            ...(normalizedSelectionMode === 'selected' ? { selectedCount: resolved.total } : {}),
          }
        : sourceType === 'newsletter_subscribers'
          ? {
              subscriberSearch:
                normalizedSelectionMode === 'selected'
                  ? ''
                  : String(filterCriteria?.search || '').trim(),
              subscriberCount: resolved.total,
              selectionMode: normalizedSelectionMode,
              ...(normalizedSelectionMode === 'selected' ? { selectedCount: resolved.total } : {}),
            }
          : {
              manualCount: resolved.total,
              selectionMode: normalizedSelectionMode,
            },
    excludedRefs: Array.isArray(excludedRefs)
      ? excludedRefs.map((r) => String(r || '').trim().toLowerCase()).filter(Boolean)
      : [],
    idempotencyKey: cleanIdempotencyKey || undefined,
    stats: {
      total: resolved.total,
      sent: 0,
      failed: 0,
      pending: resolved.total,
      skipped: 0,
    },
    status: 'QUEUED',
    createdBy: actor._id,
  });

  // Snapshot toàn bộ người nhận vào hàng đợi MongoDB (`EmailDeliveryLog` status PENDING)
  const logDocs = resolved.items.map((recipient) => {
    const perRecipientSubject =
      mailCore.sanitizeSubject(interpolatePlainText(subject, recipient)) || campaign.subject;
    return {
      mode: 'manual_bulk',
      priority: 'bulk',
      campaignId: campaign._id,
      eventType: 'ADMIN_EMAIL_CAMPAIGN',
      recipientEmail: recipient.email,
      recipientName: recipient.fullName || '',
      recipientRef: {
        fullName: recipient.fullName || '',
        orderCode: recipient.orderCode || '',
        tourName: recipient.tourName || '',
        departureDate: recipient.departureDate || '',
        meetingPoint: recipient.meetingPoint || '',
        role: recipient.role || 'manual',
      },
      subject: perRecipientSubject,
      status: 'PENDING',
      attempts: 0,
    };
  });

  await EmailDeliveryLog.insertMany(logDocs, { ordered: false });

  await auditLogService.log({
    actor_user_id: actor._id,
    action: 'EMAIL_CAMPAIGN_CREATED',
    resource: 'EmailCampaign',
    new_value: {
      campaign_id: String(campaign._id),
      title: campaign.title,
      source_type: campaign.sourceType,
      total_recipients: resolved.total,
      suppressed_count: resolved.suppressedCount,
    },
    reason: `Tạo chiến dịch gửi email: ${campaign.title}`,
    ip_address: ip,
    user_agent: userAgent,
  });

  return {
    campaign: campaign.toObject(),
    duplicate: false,
    quota,
    willPauseOnQuota: resolved.total > quota.remainingBulk,
  };
}

async function listCampaigns({ page = 1, limit = 15, status = '', search = '' } = {}) {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.max(1, Math.min(50, parseInt(limit, 10) || 15));
  const skip = (pageNum - 1) * limitNum;

  const filter = {};
  if (status && String(status).trim()) {
    filter.status = String(status).trim();
  }
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { subject: regex }];
  }

  const [items, total] = await Promise.all([
    EmailCampaign.find(filter)
      .populate('createdBy', 'full_name email')
      .select('-bodyHtml -bodyText')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    EmailCampaign.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  };
}

async function getCampaignDetail({ id, page = 1, limit = 25, logStatus = '' } = {}) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError(400, 'ID chiến dịch không hợp lệ.');
  }

  const campaign = await EmailCampaign.findById(id)
    .populate('createdBy', 'full_name email')
    .lean();

  if (!campaign) {
    throw createHttpError(404, 'Không tìm thấy chiến dịch email.');
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 25));
  const skip = (pageNum - 1) * limitNum;

  const logFilter = { campaignId: campaign._id };
  if (logStatus && String(logStatus).trim()) {
    logFilter.status = String(logStatus).trim();
  }

  const [logs, totalLogs] = await Promise.all([
    EmailDeliveryLog.find(logFilter)
      .sort({ updatedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    EmailDeliveryLog.countDocuments(logFilter),
  ]);

  return {
    campaign,
    logs,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total: totalLogs,
      totalPages: Math.max(1, Math.ceil(totalLogs / limitNum)),
    },
  };
}

async function cancelCampaign({ actor, id, reason = '', ip = '', userAgent = '' }) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError(400, 'ID chiến dịch không hợp lệ.');
  }

  const campaign = await EmailCampaign.findById(id);
  if (!campaign) {
    throw createHttpError(404, 'Không tìm thấy chiến dịch email.');
  }

  if (!['QUEUED', 'PROCESSING', 'PAUSED_QUOTA'].includes(campaign.status)) {
    throw createHttpError(400, 'Chỉ có thể hủy chiến dịch đang chờ gửi, đang xử lý hoặc tạm dừng do hạn mức.');
  }

  await EmailDeliveryLog.updateMany(
    { campaignId: campaign._id, status: 'PENDING' },
    {
      $set: {
        status: 'SKIPPED',
        errorMessage: 'Chiến dịch đã bị hủy bởi quản trị viên',
        errorType: null,
        lockedUntil: null,
        lockToken: null,
      },
    }
  );

  // Đồng bộ lại stats chính xác từ sổ cái
  const agg = await EmailDeliveryLog.aggregate([
    { $match: { campaignId: campaign._id } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const counts = { SENT: 0, FAILED: 0, PENDING: 0, SENDING: 0, SKIPPED: 0 };
  for (const row of agg) {
    if (counts[row._id] !== undefined) counts[row._id] = row.count;
  }

  const oldStatus = campaign.status;
  campaign.status = 'CANCELLED';
  campaign.completedAt = new Date();
  campaign.stats = {
    total: campaign.stats?.total || Object.values(counts).reduce((a, b) => a + b, 0),
    sent: counts.SENT,
    failed: counts.FAILED,
    pending: counts.PENDING + counts.SENDING,
    skipped: counts.SKIPPED,
  };
  await campaign.save();

  await auditLogService.log({
    actor_user_id: actor._id,
    action: 'EMAIL_CAMPAIGN_CANCELLED',
    resource: 'EmailCampaign',
    old_value: { status: oldStatus },
    new_value: { status: 'CANCELLED', stats: campaign.stats },
    reason: String(reason || '').trim() || `Hủy chiến dịch email: ${campaign.title}`,
    ip_address: ip,
    user_agent: userAgent,
  });

  return campaign.toObject();
}

async function listDeliveryLogs({
  page = 1,
  limit = 20,
  mode = '',
  status = '',
  search = '',
  fromDate = '',
  toDate = '',
} = {}) {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const filter = {};
  if (mode && ['auto', 'manual_bulk', 'test'].includes(mode)) {
    filter.mode = mode;
  }
  if (status && ['PENDING', 'SENDING', 'SENT', 'FAILED', 'SKIPPED'].includes(status)) {
    filter.status = status;
  }
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { recipientEmail: regex },
      { recipientName: regex },
      { subject: regex },
      { eventType: regex },
    ];
  }
  if (fromDate || toDate) {
    filter.createdAt = {};
    if (fromDate) {
      const from = new Date(fromDate);
      if (!Number.isNaN(from.getTime())) filter.createdAt.$gte = from;
    }
    if (toDate) {
      const to = new Date(toDate);
      if (!Number.isNaN(to.getTime())) {
        to.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = to;
      }
    }
    if (Object.keys(filter.createdAt).length === 0) delete filter.createdAt;
  }

  const [items, total] = await Promise.all([
    EmailDeliveryLog.find(filter)
      .populate('campaignId', 'title status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    EmailDeliveryLog.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  };
}

async function getQuotaInfo() {
  const [quota, activeCounts] = await Promise.all([
    mailCore.getDailyQuotaStatus(),
    EmailCampaign.aggregate([
      { $match: { status: { $in: ['QUEUED', 'PROCESSING', 'PAUSED_QUOTA'] } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const byStatus = { QUEUED: 0, PROCESSING: 0, PAUSED_QUOTA: 0 };
  for (const row of activeCounts) {
    if (byStatus[row._id] !== undefined) byStatus[row._id] = row.count;
  }

  return {
    ...quota,
    activeCampaigns: {
      queued: byStatus.QUEUED,
      processing: byStatus.PROCESSING,
      pausedQuota: byStatus.PAUSED_QUOTA,
    },
  };
}

module.exports = {
  ALLOWED_THEME_COLORS,
  buildCampaignRenderedEmail,
  previewRecipients,
  previewRender,
  sendTestEmail,
  createCampaign,
  listCampaigns,
  getCampaignDetail,
  cancelCampaign,
  listDeliveryLogs,
  getQuotaInfo,
};
