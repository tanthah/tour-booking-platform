const notificationService = require('../services/notification.service');
const { isAdminOrStaffUser } = require('../../../infrastructure/realtime/notifications.gateway');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');

/**
 * Xác định tự động kênh nhận thông báo ('admin' | 'customer') từ route hoặc vai trò JWT của req.user (HIGH-06).
 */
function resolveRecipientType(req) {
  if (req.notificationRecipientType) {
    return req.notificationRecipientType;
  }
  const isStaffOrAdmin = isAdminOrStaffUser(req.user);
  if (req.query?.scope === 'customer') return 'customer';
  if (req.query?.scope === 'admin' && isStaffOrAdmin) return 'admin';
  return isStaffOrAdmin ? 'admin' : 'customer';
}

/**
 * GET /api/notifications | /api/v1/customer/notifications | /api/v1/admin/notifications
 */
const getMyNotifications = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const recipientType = resolveRecipientType(req);
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const isRead =
    req.query.isRead === 'true' ? true : req.query.isRead === 'false' ? false : undefined;

  const result = await notificationService.getNotificationsForUser(userId, {
    page,
    limit,
    isRead,
    recipientType,
  });

  return ApiResponse.success(res, 200, 'Lấy danh sách thông báo thành công', result);
});

/**
 * GET /api/notifications/unread-count
 */
const getUnreadCount = asyncHandler(async (req, res) => {
  const recipientType = resolveRecipientType(req);
  const count = await notificationService.getUnreadCount(req.user._id, recipientType);
  return ApiResponse.success(res, 200, 'Lấy số thông báo chưa đọc thành công', {
    unreadCount: count,
  });
});

/**
 * PATCH /api/notifications/:id/read
 */
const markAsRead = asyncHandler(async (req, res) => {
  const recipientType = resolveRecipientType(req);
  const notification = await notificationService.markAsRead(
    req.params.id,
    req.user._id,
    recipientType
  );
  return ApiResponse.success(res, 200, 'Đã đánh dấu thông báo là đã đọc', { notification });
});

/**
 * PATCH /api/notifications/read-all
 */
const markAllAsRead = asyncHandler(async (req, res) => {
  const recipientType = resolveRecipientType(req);
  const modifiedCount = await notificationService.markAllAsRead(req.user._id, recipientType);
  return ApiResponse.success(
    res,
    200,
    `Đã đánh dấu ${modifiedCount} thông báo là đã đọc`,
    { modifiedCount }
  );
});

/**
 * DELETE /api/notifications/:id
 */
const deleteNotification = asyncHandler(async (req, res) => {
  const recipientType = resolveRecipientType(req);
  await notificationService.deleteNotification(req.params.id, req.user._id, recipientType);
  return ApiResponse.success(res, 200, 'Xóa thông báo thành công');
});

module.exports = {
  getMyNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
};
