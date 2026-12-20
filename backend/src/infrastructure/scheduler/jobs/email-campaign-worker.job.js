const crypto = require('crypto');
const mongoose = require('mongoose');
const { EmailCampaign } = require('../../../modules/emails/models/emailCampaign.model');
const { NewsletterSubscriber } = require('../../../modules/emails/models/newsletterSubscriber.model');
const EmailDeliveryLog = require('../../mailer/models/email-delivery-log.model');
const mailCore = require('../../mailer/mail-core.service');
const { getBrandSettings } = require('../../mailer/email-brand.helper');
const { FRONTEND_URL } = require('../../../config/app.config');
const {
  buildCampaignRenderedEmail,
} = require('../../../modules/emails/services/email-campaign.service');
const notificationService = require('../../../modules/notifications/services/notification.service');
const EVENTS = require('../../../modules/notifications/events/notification.events');

const BATCH_SIZE = 50;
const LOCK_DURATION_MS = 5 * 60 * 1000;
const MAX_CAMPAIGNS_PER_TICK = 3;

let isRunning = false;

async function syncCampaignStatsAndFinalize(campaign) {
  const agg = await EmailDeliveryLog.aggregate([
    { $match: { campaignId: campaign._id } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const counts = { SENT: 0, FAILED: 0, PENDING: 0, SENDING: 0, SKIPPED: 0 };
  for (const row of agg) {
    if (counts[row._id] !== undefined) counts[row._id] = row.count;
  }

  const remaining = counts.PENDING + counts.SENDING;
  const total = Math.max(
    campaign.stats?.total || 0,
    counts.SENT + counts.FAILED + remaining + counts.SKIPPED
  );

  const stats = {
    total,
    sent: counts.SENT,
    failed: counts.FAILED,
    pending: remaining,
    skipped: counts.SKIPPED,
  };

  if (remaining === 0) {
    let finalStatus = 'COMPLETED';
    if (counts.FAILED > 0 && counts.SENT > 0) finalStatus = 'PARTIAL_FAILED';
    else if (counts.FAILED > 0 && counts.SENT === 0) finalStatus = 'FAILED';

    await EmailCampaign.updateOne(
      { _id: campaign._id, status: { $ne: 'CANCELLED' } },
      {
        $set: {
          status: finalStatus,
          stats,
          completedAt: new Date(),
        },
      }
    );

    if (campaign.createdBy) {
      const statusText =
        finalStatus === 'COMPLETED'
          ? 'hoàn tất'
          : finalStatus === 'PARTIAL_FAILED'
            ? 'hoàn tất một phần'
            : 'gặp lỗi khi gửi';
      await notificationService.sendAdminNotification({
        recipientId: campaign.createdBy,
        eventType: EVENTS.ADMIN_EMAIL_CAMPAIGN_RESULT,
        title: `Chiến dịch "${campaign.title}" đã ${statusText}`,
        body: `Kết quả: ${counts.SENT}/${total} đã gửi, ${counts.FAILED} thất bại, ${counts.SKIPPED} bỏ qua.`,
        link: '/admin/emails',
        metadata: {
          campaignId: String(campaign._id),
          status: finalStatus,
          stats,
        },
      });
    }
    return { finalized: true, finalStatus, stats };
  }

  await EmailCampaign.updateOne(
    { _id: campaign._id, status: { $ne: 'CANCELLED' } },
    { $set: { stats } }
  );
  return { finalized: false, stats };
}

async function claimLogsForCampaign(campaignId, limitCount, lockToken) {
  const claimed = [];
  const now = new Date();
  const lockedUntil = new Date(now.getTime() + LOCK_DURATION_MS);

  for (let i = 0; i < limitCount; i += 1) {
    const doc = await EmailDeliveryLog.findOneAndUpdate(
      {
        campaignId,
        $or: [
          { status: 'PENDING' },
          { status: 'SENDING', lockedUntil: { $lt: now } },
        ],
      },
      {
        $set: {
          status: 'SENDING',
          lockToken,
          lockedUntil,
          lastAttemptAt: now,
        },
        $inc: { attempts: 1 },
      },
      {
        sort: { createdAt: 1 },
        new: true,
      }
    ).lean();

    if (!doc) break;
    claimed.push(doc);
  }

  return claimed;
}

async function processCampaign(campaign) {
  const quota = await mailCore.getDailyQuotaStatus();
  if (!quota.canSendBulk) {
    if (campaign.status !== 'PAUSED_QUOTA') {
      await EmailCampaign.updateOne(
        { _id: campaign._id, status: { $in: ['QUEUED', 'PROCESSING'] } },
        { $set: { status: 'PAUSED_QUOTA' } }
      );
      if (campaign.createdBy) {
        await notificationService.sendAdminNotification({
          recipientId: campaign.createdBy,
          eventType: EVENTS.ADMIN_EMAIL_CAMPAIGN_RESULT,
          title: `Chiến dịch "${campaign.title}" tạm dừng do hết hạn mức ngày`,
          body: 'Hệ thống đã tạm dừng gửi chiến dịch để bảo vệ hạn mức email giao dịch/OTP và sẽ tự tiếp tục khi sang ngày mới.',
          link: '/admin/emails',
          metadata: { campaignId: String(campaign._id), status: 'PAUSED_QUOTA' },
        });
      }
    }
    return { quotaExhausted: true };
  }

  const batchLimit = Math.min(BATCH_SIZE, quota.remainingBulk);
  const lockToken = crypto.randomBytes(8).toString('hex');
  const claimedLogs = await claimLogsForCampaign(campaign._id, batchLimit, lockToken);

  if (claimedLogs.length === 0) {
    await syncCampaignStatsAndFinalize(campaign);
    return { quotaExhausted: false };
  }

  if (campaign.status !== 'PROCESSING') {
    await EmailCampaign.updateOne(
      { _id: campaign._id, status: { $in: ['QUEUED', 'PAUSED_QUOTA'] } },
      { $set: { status: 'PROCESSING' } }
    );
  }

  const brand = await getBrandSettings();

  // Tự động gắn liên kết hủy đăng ký cho chiến dịch gửi khách đăng ký nhận bản tin
  const unsubscribeUrlByEmail = new Map();
  if (campaign.sourceType === 'newsletter_subscribers') {
    const rawBase = String(process.env.BACKEND_URL || FRONTEND_URL || '')
      .trim()
      .replace(/\/$/, '');
    if (rawBase) {
      const emails = claimedLogs.map((l) => String(l.recipientEmail || '').trim().toLowerCase());
      const subs = await NewsletterSubscriber.find({ email: { $in: emails } })
        .select('email unsubscribeToken')
        .lean();
      for (const sub of subs) {
        if (sub.email && sub.unsubscribeToken) {
          unsubscribeUrlByEmail.set(
            String(sub.email).toLowerCase(),
            `${rawBase}/api/v1/customer/newsletter/unsubscribe?token=${encodeURIComponent(sub.unsubscribeToken)}`
          );
        }
      }
    }
  }

  const entries = claimedLogs.map((log) => {
    const vars =
      log.recipientRef && typeof log.recipientRef === 'object'
        ? log.recipientRef
        : { fullName: log.recipientName || '' };
    const rendered = buildCampaignRenderedEmail({
      subject: campaign.subject,
      bodySource: campaign.bodySource,
      themeColor: campaign.themeColor,
      ctaLabel: campaign.ctaLabel,
      ctaUrl: campaign.ctaUrl,
      variables: vars,
      brand,
      unsubscribeUrl: unsubscribeUrlByEmail.get(String(log.recipientEmail || '').toLowerCase()) || '',
    });
    return {
      to: log.recipientEmail,
      subject: rendered.subject || log.subject || campaign.subject,
      html: rendered.html,
      text: rendered.text,
      replyTo: campaign.replyTo || undefined,
      tags: [
        { name: 'campaign_id', value: String(campaign._id) },
        { name: 'category', value: 'operational' },
      ],
    };
  });

  const results = await mailCore.sendBatchBulk(entries, {
    idempotencyKey: `camp-${String(campaign._id)}-${lockToken}`,
  });

  const now = new Date();
  const bulkOps = claimedLogs.map((log, idx) => {
    const res = results[idx] || {
      status: 'FAILED',
      errorMessage: 'Không nhận được kết quả từ dịch vụ gửi email',
      errorType: 'transient',
    };

    const updateFields = {
      status: res.status,
      lockToken: null,
      lockedUntil: null,
    };

    if (res.status === 'SENT') {
      updateFields.providerMessageId = res.messageId || null;
      updateFields.sentAt = now;
      updateFields.errorMessage = null;
      updateFields.errorType = null;
    } else {
      updateFields.errorMessage = String(res.errorMessage || 'Gửi email thất bại').slice(0, 1000);
      updateFields.errorType = res.errorType || 'transient';
    }

    return {
      updateOne: {
        filter: { _id: log._id, lockToken },
        update: { $set: updateFields },
      },
    };
  });

  if (bulkOps.length > 0) {
    await EmailDeliveryLog.bulkWrite(bulkOps, { ordered: false });
  }

  await syncCampaignStatsAndFinalize(campaign);
  return { quotaExhausted: false };
}

async function run() {
  if (isRunning) return;
  if (mongoose.connection.readyState !== 1) return;

  isRunning = true;
  try {
    const campaigns = await EmailCampaign.find({
      status: { $in: ['PROCESSING', 'QUEUED', 'PAUSED_QUOTA'] },
    })
      .sort({ createdAt: 1 })
      .limit(MAX_CAMPAIGNS_PER_TICK)
      .lean();

    for (const campaign of campaigns) {
      const outcome = await processCampaign(campaign);
      if (outcome.quotaExhausted) break;
    }
  } catch (err) {
    console.error('[Scheduler][email-campaign-worker] Lỗi xử lý hàng đợi email:', err.message);
  } finally {
    isRunning = false;
  }
}

module.exports = {
  name: 'email-campaign-worker',
  intervalMs: 10 * 1000,
  enabled: true,
  run,
};
