/**
 * Danh sách hằng số eventType của module Notifications.
 * Import file này thay vì hardcode string ở các module nghiệp vụ.
 */

const NOTIFICATION_EVENTS = {
  // ============================================================
  // CUSTOMER EVENTS
  // ============================================================

  /** Đặt tour thành công */
  ORDER_CREATED: 'ORDER_CREATED',

  /** Thanh toán thành công */
  PAYMENT_SUCCESS: 'PAYMENT_SUCCESS',

  /** Nhắc thanh toán phần còn lại trước mốc hạn D-16 (MED-04) */
  PAYMENT_REMINDER: 'PAYMENT_REMINDER',

  /** Khách gửi yêu cầu hủy – xác nhận hệ thống đã nhận */
  CANCEL_REQUESTED: 'CANCEL_REQUESTED',

  /** Yêu cầu hủy tour được Admin duyệt */
  CANCEL_APPROVED: 'CANCEL_APPROVED',

  /** Yêu cầu hủy tour bị Admin từ chối */
  CANCEL_REJECTED: 'CANCEL_REJECTED',

  /** Hoàn tiền thành công */
  REFUND_SUCCESS: 'REFUND_SUCCESS',

  /** Lịch khởi hành bị thay đổi (giữ nguyên — chưa kích hoạt ở v1 do departure.service chặn sửa ngày khi có booking) */
  DEPARTURE_CHANGED: 'DEPARTURE_CHANGED',

  /** Lịch khởi hành bị hủy */
  DEPARTURE_CANCELLED: 'DEPARTURE_CANCELLED',

  /** Nhắc lịch trước khởi hành (T-48h -> T-24h) */
  DEPARTURE_REMINDER: 'DEPARTURE_REMINDER',

  /** Đơn tự động hủy do quá hạn QR thanh toán 15 phút (chỉ thông báo chuông) */
  ORDER_AUTO_CANCELLED: 'ORDER_AUTO_CANCELLED',

  /** Điểm tập trung được cập nhật */
  MEETING_POINT_CHANGED: 'MEETING_POINT_CHANGED',

  /** Thiệp điện tử cá nhân được phát hành */
  CARD_PUBLISHED: 'CARD_PUBLISHED',

  /** Ảnh hành trình được thêm (realtime-only — chưa kích hoạt ở v1, hoãn giai đoạn sau) */
  PHOTO_ADDED: 'PHOTO_ADDED',

  /** Tin tức du lịch mới được xuất bản (Web notification — I.7) */
  NEWS_PUBLISHED: 'NEWS_PUBLISHED',

  /** Cập nhật hành trình thực tế (hợp nhất JourneyNotification lên chuông tổng — MED-04) */
  JOURNEY_UPDATED: 'JOURNEY_UPDATED',

  // ============================================================
  // ADMIN / STAFF EVENTS (HIGH-06)
  // ============================================================
  ADMIN_NEW_ORDER: 'ADMIN_NEW_ORDER',
  ADMIN_ORDER_OVERDUE: 'ADMIN_ORDER_OVERDUE',
  ADMIN_CANCEL_REQUEST: 'ADMIN_CANCEL_REQUEST',
  ADMIN_CANCEL_PENDING_APPROVAL: 'ADMIN_CANCEL_PENDING_APPROVAL',
  ADMIN_REFUND_FAILED: 'ADMIN_REFUND_FAILED',
  ADMIN_DEPARTURE_ALERT: 'ADMIN_DEPARTURE_ALERT',
  ADMIN_NEW_EMPLOYEE: 'ADMIN_NEW_EMPLOYEE',
  ADMIN_NEW_CONTACT: 'ADMIN_NEW_CONTACT',
  ADMIN_PERMISSION_CHANGED: 'ADMIN_PERMISSION_CHANGED',
  ADMIN_ARTICLE_REVIEW: 'ADMIN_ARTICLE_REVIEW',
  ADMIN_ARTICLE_RESULT: 'ADMIN_ARTICLE_RESULT',
  ADMIN_CARD_REVIEW: 'ADMIN_CARD_REVIEW',
  ADMIN_CARD_RESULT: 'ADMIN_CARD_RESULT',
  ADMIN_EMAIL_CAMPAIGN_RESULT: 'ADMIN_EMAIL_CAMPAIGN_RESULT',
};

module.exports = NOTIFICATION_EVENTS;
