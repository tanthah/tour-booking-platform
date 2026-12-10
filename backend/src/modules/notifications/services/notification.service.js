const mongoose = require('mongoose');
const Notification = require('../models/notification.model');
const contentBuilders = require('./notification-builders');
const notificationEmailService = require('../../../infrastructure/mailer/notification-email.service');
const notificationsGateway = require('../../../infrastructure/realtime/notifications.gateway');

/**
 * Lưu Socket.IO server instance vào notifications.gateway (gọi 1 lần từ server.js).
 */
const setIO = (io) => {
  notificationsGateway.setIO(io);
};

const emitToCustomer = (userId, eventName, payload) => {
  notificationsGateway.emitToCustomer(userId, eventName, payload);
};

const emitToAdmin = (userId, eventName, payload) => {
  notificationsGateway.emitToAdmin(userId, eventName, payload);
};

/**
 * Tạo bản ghi thông báo cho Customer, phát Socket.IO đến `customer:{userId}` và gửi email (trừ khi `skipEmail: true`).
 */
const sendCustomerNotification = async (eventType, userId, data = {}) => {
  try {
    const builder = contentBuilders[eventType];
    if (!builder) {
      console.warn(`[Notification] Không có builder cho eventType: ${eventType}`);
      return null;
    }

    const content = builder(data);

    // Sự kiện realtime-only (VD: PHOTO_ADDED) không lưu DB
    if (!content) {
      emitToCustomer(userId, eventType, { eventType, ...data });
      return null;
    }

    const notification = await Notification.create({
      recipientId: userId,
      recipientType: 'customer',
      eventType,
      title: content.title,
      body: content.body,
      link: content.link || null,
      metadata: data,
      isRead: false,
    });

    emitToCustomer(userId, 'notification:new', {
      _id: notification._id,
      recipientType: 'customer',
      eventType,
      title: content.title,
      body: content.body,
      link: content.link || null,
      metadata: data,
      isRead: false,
      createdAt: notification.createdAt,
    });

    if (!data.skipEmail) {
      notificationEmailService.sendCustomerEventEmail(eventType, userId, data).catch((err) => {
        console.error(`[Notification] Lỗi gửi email [${eventType}] cho user ${userId}:`, err.message);
      });
    }

    return notification;
  } catch (err) {
    console.error(`[Notification] Lỗi gửi thông báo [${eventType}] cho user ${userId}:`, err.message);
    return null;
  }
};

/**
 * Gửi thông báo nội bộ cho 1 Admin / Trưởng phòng / Nhân viên.
 * Phát đúng room `admin:{recipientId}` (sửa lỗi HIGH-06 phát nhầm `customer:{recipientId}`).
 */
const sendAdminNotification = async ({
  recipientId,
  eventType,
  title,
  body,
  link,
  metadata = {},
}) => {
  if (!recipientId || !eventType) return null;
  try {
    const built = contentBuilders[eventType] ? contentBuilders[eventType](metadata) : null;
    const finalTitle = title || built?.title || 'Thông báo quản trị';
    const finalBody = body || built?.body || 'Bạn có một thông báo mới cần xử lý.';
    const finalLink = link !== undefined ? link : (built?.link || '/admin');

    const doc = await Notification.create({
      recipientId,
      recipientType: 'admin',
      eventType,
      title: finalTitle,
      body: finalBody,
      link: finalLink,
      metadata,
      isRead: false,
    });

    emitToAdmin(recipientId, 'notification:new', {
      _id: doc._id,
      recipientId: doc.recipientId,
      recipientType: 'admin',
      eventType: doc.eventType,
      title: doc.title,
      body: doc.body,
      link: doc.link,
      metadata: doc.metadata,
      isRead: false,
      createdAt: doc.createdAt,
    });

    return doc;
  } catch (err) {
    console.error('[NotificationService] Lỗi gửi admin notification:', err.message);
    return null;
  }
};

/**
 * Tìm toàn bộ Admin & Staff đang hoạt động có mã quyền tương ứng (H1: chọn đủ status/deleted_at/position/permission_overrides).
 * @param {string|string[]} requiredPermissions
 * @param {string|ObjectId|null} excludeUserId
 * @returns {Promise<Array<{ _id: any, email: string, full_name: string }>>}
 */
const findEligibleAdminRecipients = async (requiredPermissions, excludeUserId = null) => {
  const UserModel = mongoose.models.User || require('../../auth/models/user.model');
  const permissionService = require('../../rbac/services/permission.service');

  const permsNeeded = Array.isArray(requiredPermissions)
    ? requiredPermissions.filter(Boolean)
    : requiredPermissions
      ? [requiredPermissions]
      : [];

  const candidates = await UserModel.find({
    status: 'ACTIVE',
    deleted_at: null,
  })
    .populate('role_id')
    .populate('department_id')
    .select('_id roles role_id department_id status deleted_at position permission_overrides custom_permissions direct_permissions email full_name')
    .lean();

  const excludeStr = excludeUserId ? String(excludeUserId) : null;
  const eligibleMap = new Map();

  for (const user of candidates) {
    const uid = String(user._id);
    if (excludeStr && uid === excludeStr) continue;

    const roleCode = String(user.role_id?.code || '').toLowerCase();
    const isSystemAdmin =
      roleCode === 'admin' || (Array.isArray(user.roles) && user.roles.includes('ADMIN'));

    if (isSystemAdmin) {
      eligibleMap.set(uid, { _id: user._id, email: user.email || '', full_name: user.full_name || '' });
      continue;
    }

    const isStaff =
      roleCode.includes('staff') || (Array.isArray(user.roles) && user.roles.includes('STAFF'));
    if (!isStaff) continue;

    if (permsNeeded.length === 0) {
      eligibleMap.set(uid, { _id: user._id, email: user.email || '', full_name: user.full_name || '' });
      continue;
    }

    const effectivePerms = await permissionService.getEffectivePermissions(user);
    if (permsNeeded.some((code) => effectivePerms.includes(code))) {
      eligibleMap.set(uid, { _id: user._id, email: user.email || '', full_name: user.full_name || '' });
    }
  }

  return Array.from(eligibleMap.values());
};

/**
 * Tìm toàn bộ Admin & Staff đang hoạt động có mã quyền tương ứng và gửi thông báo realtime tới kênh Admin (HIGH-06).
 * @param {string|string[]} requiredPermissions - Mã quyền hoặc danh sách mã quyền (khớp bất kỳ)
 * @param {{ eventType: string, title?: string, body?: string, link?: string, metadata?: object, excludeUserId?: string|ObjectId }} payload
 */
const notifyAdminsByPermission = async (requiredPermissions, payload = {}) => {
  const { eventType, title, body, link, metadata = {}, excludeUserId = null } = payload;
  if (!eventType) return [];

  try {
    const recipients = await findEligibleAdminRecipients(requiredPermissions, excludeUserId);
    if (recipients.length === 0) return [];

    const results = await Promise.allSettled(
      recipients.map((recipient) =>
        sendAdminNotification({
          recipientId: recipient._id,
          eventType,
          title,
          body,
          link,
          metadata,
        })
      )
    );

    return results
      .filter((r) => r.status === 'fulfilled' && r.value)
      .map((r) => r.value);
  } catch (err) {
    console.error(`[NotificationService.notifyAdminsByPermission] Lỗi [${eventType}]:`, err.message);
    return [];
  }
};

// ============================================================
//  CÁC HÀM TRUY VẤN & CẬP NHẬT CHO CONTROLLER (Phân tách recipientType)
// ============================================================

const getNotificationsForUser = async (
  userId,
  { page = 1, limit = 20, isRead, recipientType = 'customer' } = {}
) => {
  const skip = (page - 1) * limit;
  const baseFilter = { recipientId: userId, recipientType };
  const filter = isRead === undefined ? baseFilter : { ...baseFilter, isRead };

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ ...baseFilter, isRead: false }),
  ]);

  return {
    notifications,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    unreadCount,
  };
};

const getUnreadCount = async (userId, recipientType = 'customer') => {
  return Notification.countDocuments({
    recipientId: userId,
    recipientType,
    isRead: false,
  });
};

const markAsRead = async (notificationId, userId, recipientType) => {
  const filter = {
    _id: notificationId,
    recipientId: userId,
    ...(recipientType ? { recipientType } : {}),
  };
  const notification = await Notification.findOneAndUpdate(
    filter,
    { $set: { isRead: true } },
    { new: true }
  );
  if (!notification) {
    const err = new Error('Thông báo không tồn tại hoặc bạn không có quyền.');
    err.statusCode = 404;
    throw err;
  }
  return notification;
};

const markAllAsRead = async (userId, recipientType = 'customer') => {
  const result = await Notification.updateMany(
    { recipientId: userId, recipientType, isRead: false },
    { $set: { isRead: true } }
  );
  return result.modifiedCount;
};

const deleteNotification = async (notificationId, userId, recipientType) => {
  const filter = {
    _id: notificationId,
    recipientId: userId,
    ...(recipientType ? { recipientType } : {}),
  };
  const notification = await Notification.findOneAndDelete(filter);
  if (!notification) {
    const err = new Error('Thông báo không tồn tại hoặc bạn không có quyền.');
    err.statusCode = 404;
    throw err;
  }
  return notification;
};

module.exports = {
  setIO,
  sendCustomerNotification,
  sendAdminNotification,
  findEligibleAdminRecipients,
  notifyAdminsByPermission,
  emitToCustomer,
  emitToAdmin,
  getNotificationsForUser,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
};
