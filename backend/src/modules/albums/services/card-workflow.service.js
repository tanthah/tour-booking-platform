const SouvenirCard = require('../models/souvenirCard.model');
const auditLogService = require('../../audit/services/auditLog.service');
const notificationService = require('../../notifications/services/notification.service');
const EVENTS = require('../../notifications/events/notification.events');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const cardEmailService = require('./card-email.service');
const { createHttpError } = require('./albums.helper');

function isAdminUser(user) {
  return (
    user?.role_id?.code === 'admin' ||
    (Array.isArray(user?.roles) && user.roles.includes('ADMIN'))
  );
}

function notifyCardCreatorResult(card, actorUser, { result, title, body }) {
  const targetId = card?.submitted_by || card?.created_by;
  if (!targetId) return;
  if (actorUser?._id && String(targetId) === String(actorUser._id)) return;
  notificationService
    .sendAdminNotification({
      recipientId: targetId,
      eventType: EVENTS.ADMIN_CARD_RESULT,
      title,
      body,
      link: card.album_id ? `/admin/souvenirs/albums/${card.album_id}` : '/admin/souvenirs',
      metadata: {
        cardId: card._id.toString(),
        albumId: card.album_id?.toString() || null,
        result,
      },
    })
    .catch(() => {});
}

function notifyCustomerCardPublished(card) {
  if (!card?.owner_user_id) return;
  notificationService
    .sendCustomerNotification(EVENTS.CARD_PUBLISHED, card.owner_user_id, {
      cardId: card.public_code || card._id.toString(),
      tourName: card.tour_info_snapshot?.tour_name || 'chuyến đi của bạn',
      skipEmail: true, // Email thiệp đã được gửi qua cardEmailService.sendCardsNotification
    })
    .catch(() => {});
}

class CardWorkflowService {
  /**
   * Gửi thiệp sang Admin chờ duyệt (DRAFT / REVISION_REQUESTED -> PENDING_REVIEW)
   */
  async submitReview(cardId, user) {
    const card = await SouvenirCard.findOne({ _id: cardId, deleted_at: null });
    if (!card) {
      throw createHttpError(404, 'Không tìm thấy thiệp');
    }

    if (!['DRAFT', 'REVISION_REQUESTED'].includes(card.status)) {
      throw createHttpError(
        400,
        `Chỉ có thể gửi duyệt thiệp ở trạng thái DRAFT hoặc REVISION_REQUESTED (hiện tại: ${card.status})`
      );
    }

    if (!card.cover_photo?.url) {
      throw createHttpError(400, 'Thiệp chưa có ảnh bìa hợp lệ');
    }

    const fromStatus = card.status;
    card.status = 'PENDING_REVIEW';
    card.submitted_at = new Date();
    card.submitted_by = user._id;

    card.review_history.push({
      action: 'SUBMIT',
      actor_id: user._id,
      from_status: fromStatus,
      to_status: 'PENDING_REVIEW',
      comment: 'Nhân viên gửi yêu cầu duyệt',
      created_at: new Date(),
    });

    await card.save();

    await auditLogService.log({
      actor_user_id: user._id,
      action: 'SOUVENIR_CARD_SUBMITTED',
      resource: `SouvenirCard:${card._id}`,
    });

    // Thông báo realtime cho Admin / Người có quyền duyệt thiệp kỷ niệm (HIGH-06)
    notificationService
      .notifyAdminsByPermission(PERMISSIONS.SOUVENIR_CARD_REVIEW, {
        eventType: EVENTS.ADMIN_CARD_REVIEW,
        excludeUserId: user?._id,
        metadata: {
          cardId: card._id.toString(),
          albumId: card.album_id?.toString(),
          customerName: card.recipient_name || '',
        },
      })
      .catch(() => {});

    return card;
  }

  /**
   * Gửi duyệt hàng loạt tất cả thiệp nháp trong album
   */
  async batchSubmitReview(albumId, user) {
    const cards = await SouvenirCard.find({
      album_id: albumId,
      status: { $in: ['DRAFT', 'REVISION_REQUESTED'] },
      deleted_at: null,
    });

    let submitted = 0;
    const errors = [];

    for (const card of cards) {
      try {
        await this.submitReview(card._id, user);
        submitted++;
      } catch (err) {
        errors.push({ card_id: card._id, error: err.message });
      }
    }

    return { submitted, failed: errors.length, errors };
  }

  /**
   * Admin duyệt thiệp (PENDING_REVIEW -> APPROVED)
   */
  async adminApprove(cardId, user, comment = '') {
    const card = await SouvenirCard.findOne({ _id: cardId, deleted_at: null });
    if (!card) {
      throw createHttpError(404, 'Không tìm thấy thiệp');
    }

    // Tách nhiệm BR-11: người tạo thiệp không được tự duyệt (Admin được miễn)
    if (!isAdminUser(user) && card.created_by && card.created_by.toString() === user._id.toString()) {
      const err = createHttpError(403, 'Người tạo thiệp không được tự phê duyệt thiệp của chính mình');
      err.errorCode = 'PERMISSION_DENIED';
      throw err;
    }

    if (card.status !== 'PENDING_REVIEW') {
      throw createHttpError(400, `Chỉ có thể duyệt thiệp ở trạng thái PENDING_REVIEW (hiện tại: ${card.status})`);
    }

    const fromStatus = card.status;
    card.status = 'APPROVED';
    card.reviewed_at = new Date();
    card.reviewed_by = user._id;
    card.review_comment = comment.trim();

    card.review_history.push({
      action: 'APPROVE',
      actor_id: user._id,
      from_status: fromStatus,
      to_status: 'APPROVED',
      comment: comment.trim() || 'Admin duyệt nội dung',
      created_at: new Date(),
    });

    await card.save();

    await auditLogService.log({
      actor_user_id: user._id,
      action: 'SOUVENIR_CARD_APPROVED',
      resource: `SouvenirCard:${card._id}`,
      reason: comment,
    });

    notifyCardCreatorResult(card, user, {
      result: 'APPROVED',
      title: 'Thiệp kỷ niệm đã được duyệt',
      body: `Thiệp dành cho khách ${card.recipient_name || ''} đã được phê duyệt và sẵn sàng phát hành.`,
    });

    return card;
  }

  /**
   * Admin yêu cầu chỉnh sửa (PENDING_REVIEW -> REVISION_REQUESTED)
   */
  async adminRequestRevision(cardId, user, reason) {
    if (!reason || !reason.trim()) {
      throw createHttpError(400, 'Lý do yêu cầu chỉnh sửa là bắt buộc');
    }

    const card = await SouvenirCard.findOne({ _id: cardId, deleted_at: null });
    if (!card) {
      throw createHttpError(404, 'Không tìm thấy thiệp');
    }

    if (card.status !== 'PENDING_REVIEW') {
      throw createHttpError(400, `Chỉ có thể yêu cầu sửa thiệp đang PENDING_REVIEW (hiện tại: ${card.status})`);
    }

    const fromStatus = card.status;
    card.status = 'REVISION_REQUESTED';
    card.reviewed_at = new Date();
    card.reviewed_by = user._id;
    card.review_comment = reason.trim();

    card.review_history.push({
      action: 'REQUEST_REVISION',
      actor_id: user._id,
      from_status: fromStatus,
      to_status: 'REVISION_REQUESTED',
      comment: reason.trim(),
      created_at: new Date(),
    });

    await card.save();

    await auditLogService.log({
      actor_user_id: user._id,
      action: 'SOUVENIR_CARD_REVISION_REQUESTED',
      resource: `SouvenirCard:${card._id}`,
      reason,
    });

    notifyCardCreatorResult(card, user, {
      result: 'REVISION_REQUESTED',
      title: 'Thiệp kỷ niệm cần chỉnh sửa',
      body: `Thiệp dành cho khách ${card.recipient_name || ''} cần chỉnh sửa: ${reason.trim()}`,
    });

    return card;
  }

  /**
   * Admin phát hành thiệp (APPROVED -> PUBLISHED) (BR08, BR09)
   */
  async adminPublish(cardId, user) {
    const card = await SouvenirCard.findOne({ _id: cardId, deleted_at: null });
    if (!card) {
      throw createHttpError(404, 'Không tìm thấy thiệp');
    }

    if (!isAdminUser(user) && card.created_by && card.created_by.toString() === user._id.toString()) {
      const err = createHttpError(403, 'Người tạo thiệp không được tự phát hành thiệp của chính mình');
      err.errorCode = 'PERMISSION_DENIED';
      throw err;
    }

    if (card.status !== 'APPROVED') {
      throw createHttpError(400, `Chỉ có thể phát hành thiệp đã được duyệt (APPROVED) (hiện tại: ${card.status})`);
    }

    const fromStatus = card.status;
    card.status = 'PUBLISHED';
    card.published_at = new Date();
    card.published_by = user._id;

    card.review_history.push({
      action: 'PUBLISH',
      actor_id: user._id,
      from_status: fromStatus,
      to_status: 'PUBLISHED',
      comment: 'Admin phát hành thiệp',
      created_at: new Date(),
    });

    await card.save();

    await auditLogService.log({
      actor_user_id: user._id,
      action: 'SOUVENIR_CARD_PUBLISHED',
      resource: `SouvenirCard:${card._id}`,
    });

    cardEmailService.sendCardsNotification([card._id], user).catch((err) => {
      console.error('Lỗi gửi email thiệp:', err.message);
    });

    notifyCustomerCardPublished(card);
    notifyCardCreatorResult(card, user, {
      result: 'PUBLISHED',
      title: 'Thiệp kỷ niệm đã được phát hành',
      body: `Thiệp dành cho khách ${card.recipient_name || ''} đã được phát hành tới khách hàng.`,
    });

    return card;
  }

  /**
   * Admin phát hành hàng loạt thiệp đã APPROVED trong album
   */
  async batchPublish(albumId, user) {
    const approvedCards = await SouvenirCard.find({
      album_id: albumId,
      status: 'APPROVED',
      deleted_at: null,
    });

    if (approvedCards.length === 0) {
      return { published_count: 0, message: 'Không có thiệp nào ở trạng thái APPROVED để phát hành' };
    }

    const cardIds = [];
    for (const card of approvedCards) {
      if (!isAdminUser(user) && card.created_by && card.created_by.toString() === user._id.toString()) {
        continue;
      }
      card.status = 'PUBLISHED';
      card.published_at = new Date();
      card.published_by = user._id;
      card.review_history.push({
        action: 'PUBLISH',
        actor_id: user._id,
        from_status: 'APPROVED',
        to_status: 'PUBLISHED',
        comment: 'Admin phát hành hàng loạt',
        created_at: new Date(),
      });
      await card.save();
      cardIds.push(card._id);
      notifyCustomerCardPublished(card);
      notifyCardCreatorResult(card, user, {
        result: 'PUBLISHED',
        title: 'Thiệp kỷ niệm đã được phát hành',
        body: `Thiệp dành cho khách ${card.recipient_name || ''} đã được phát hành tới khách hàng.`,
      });
    }

    if (cardIds.length > 0) {
      cardEmailService.sendCardsNotification(cardIds, user).catch((err) => {
        console.error('Lỗi gửi email phát hành batch:', err.message);
      });
    }

    return {
      published_count: cardIds.length,
      card_ids: cardIds,
    };
  }

  /**
   * Admin thu hồi thiệp (PUBLISHED -> REVOKED) (BR15)
   */
  async adminRevoke(cardId, user, reason) {
    if (!reason || !reason.trim()) {
      throw createHttpError(400, 'Lý do thu hồi thiệp là bắt buộc');
    }

    const card = await SouvenirCard.findOne({ _id: cardId, deleted_at: null });
    if (!card) {
      throw createHttpError(404, 'Không tìm thấy thiệp');
    }

    if (card.status !== 'PUBLISHED') {
      throw createHttpError(400, `Chỉ có thể thu hồi thiệp đã phát hành (PUBLISHED) (hiện tại: ${card.status})`);
    }

    const fromStatus = card.status;
    card.status = 'REVOKED';
    card.revoked_at = new Date();
    card.revoked_by = user._id;
    card.revoke_reason = reason.trim();

    card.review_history.push({
      action: 'REVOKE',
      actor_id: user._id,
      from_status: fromStatus,
      to_status: 'REVOKED',
      comment: reason.trim(),
      created_at: new Date(),
    });

    await card.save();

    await auditLogService.log({
      actor_user_id: user._id,
      action: 'SOUVENIR_CARD_REVOKED',
      resource: `SouvenirCard:${card._id}`,
      reason,
    });

    notifyCardCreatorResult(card, user, {
      result: 'REVOKED',
      title: 'Thiệp kỷ niệm đã bị thu hồi',
      body: `Thiệp dành cho khách ${card.recipient_name || ''} đã bị thu hồi. Lý do: ${reason.trim()}`,
    });

    return card;
  }

  /**
   * Admin lấy danh sách thiệp chờ duyệt
   */
  async getPendingReviews(options = {}) {
    const page = Math.max(1, parseInt(options.page, 10) || 1);
    const limit = Math.max(1, parseInt(options.limit, 10) || 20);
    const skip = (page - 1) * limit;

    const query = { status: 'PENDING_REVIEW', deleted_at: null };
    if (options.album_id) query.album_id = options.album_id;

    const [total, cards, statusAgg] = await Promise.all([
      SouvenirCard.countDocuments(query),
      SouvenirCard.find(query)
        .populate('album_id', 'title')
        .populate('submitted_by', 'full_name email')
        .sort({ submitted_at: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      SouvenirCard.aggregate([
        { $match: { deleted_at: null } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const summary = {
      pending_review: 0,
      approved: 0,
      revision_requested: 0,
      published: 0,
    };
    const keyMap = {
      PENDING_REVIEW: 'pending_review',
      APPROVED: 'approved',
      REVISION_REQUESTED: 'revision_requested',
      PUBLISHED: 'published',
    };
    statusAgg.forEach((item) => {
      const key = keyMap[item._id];
      if (key) summary[key] = item.count;
    });

    return {
      cards,
      summary,
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
    };
  }
}

module.exports = new CardWorkflowService();
