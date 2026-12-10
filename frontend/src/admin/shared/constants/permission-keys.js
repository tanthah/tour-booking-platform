/**
 * Danh mục mã quyền (Permission Keys) phía Frontend Admin.
 * Đồng bộ 100% với `backend/src/common/constants/permission-keys.js` (giữ định dạng dấu chấm).
 */
export const PERMISSION_LEVELS = Object.freeze({
  ADMIN_ONLY: 'ADMIN_ONLY',
  HEAD_ONLY: 'HEAD_ONLY',
  DELEGABLE: 'DELEGABLE',
});

export const PERMISSIONS = Object.freeze({
  // Quản lý Tour
  TOUR_VIEW: 'tour.view',
  TOUR_CREATE: 'tour.create',
  TOUR_UPDATE: 'tour.update',
  TOUR_DELETE: 'tour.delete',

  // Quản lý Lịch khởi hành
  SCHEDULE_VIEW: 'schedule.view',
  SCHEDULE_CREATE: 'schedule.create',
  SCHEDULE_UPDATE: 'schedule.update',
  SCHEDULE_DELETE: 'schedule.delete',

  // Quản lý Danh mục Tour
  CATEGORY_MANAGE: 'category.manage',

  // Quản lý Đơn hàng & Hủy tour
  BOOKING_VIEW: 'booking.view',
  BOOKING_MANAGE: 'booking.manage',
  BOOKING_CANCEL_REVIEW: 'booking.cancel_review',

  // Quản lý Đánh giá Tour
  REVIEW_MANAGE: 'review.manage',

  // Quản lý Trang thông tin & Hỗ trợ
  SUPPORT_MANAGE: 'support.manage',

  // Quản lý Thanh toán & Hoàn tiền
  PAYMENT_VIEW: 'payment.view',
  REFUND_VIEW: 'refund.view',
  REFUND_APPROVE: 'refund.approve',
  REFUND_PROCESS: 'refund.process',

  // Dashboard
  DASHBOARD_VIEW: 'dashboard.view',
  DASHBOARD_REVENUE: 'dashboard.revenue',

  // Quản lý Mã giảm giá (Coupon)
  COUPON_VIEW: 'coupon.view',
  COUPON_MANAGE: 'coupon.manage',

  // Tải lên tệp/ảnh
  UPLOAD_IMAGE: 'upload.image',

  // Quản lý Khách hàng
  CUSTOMER_VIEW: 'customer.view',

  // Quản lý Tài khoản Nhân viên (Admin-only)
  USER_VIEW: 'user.view',
  USER_MANAGE: 'user.manage',

  // Quản lý Vai trò (Admin-only)
  ROLE_MANAGE: 'role.manage',

  // Quản lý Phòng ban (Admin-only)
  DEPARTMENT_VIEW: 'department.view',
  DEPARTMENT_MANAGE: 'department.manage',

  // Quản trị Nhóm của tôi (Trưởng phòng - HEAD_ONLY)
  STAFF_VIEW: 'staff.view',
  STAFF_GRANT: 'staff.grant',
  STAFF_CREATE: 'staff.create',

  // Cài đặt hệ thống (Admin-only)
  SETTINGS_MANAGE: 'settings.manage',

  // Xem lịch sử Audit Log (Admin-only)
  AUDIT_VIEW: 'audit.view',

  // Quản lý Tin tức / Bài viết
  ARTICLE_VIEW: 'article.view',
  ARTICLE_CREATE: 'article.create',
  ARTICLE_UPDATE: 'article.update',
  ARTICLE_REVIEW: 'article.review',
  ARTICLE_PUBLISH: 'article.publish',
  ARTICLE_MANAGE: 'article.manage',
  ARTICLE_CATEGORY_MANAGE: 'article_category.manage',

  // Quản lý Hành trình Tour
  JOURNEY_VIEW: 'journey.view',
  JOURNEY_MANAGE: 'journey.manage',
  JOURNEY_ADMIN: 'journey.admin',
  JOURNEY_ASSIGN_GUIDE: 'journey.assign_guide',

  // Quản lý Hướng dẫn viên
  GUIDE_VIEW: 'guide.view',
  GUIDE_MANAGE: 'guide.manage',

  // Quản lý Thiệp điện tử & Album kỷ niệm
  SOUVENIR_ALBUM_VIEW: 'souvenir.album.view',
  SOUVENIR_ALBUM_CREATE: 'souvenir.album.create',
  SOUVENIR_ALBUM_UPDATE: 'souvenir.album.update',
  SOUVENIR_ALBUM_DELETE: 'souvenir.album.delete',
  SOUVENIR_PHOTO_UPLOAD: 'souvenir.photo.upload',
  SOUVENIR_PHOTO_DELETE: 'souvenir.photo.delete',
  SOUVENIR_PHOTO_ASSIGN: 'souvenir.photo.assign',
  SOUVENIR_CARD_VIEW: 'souvenir.card.view',
  SOUVENIR_CARD_CREATE: 'souvenir.card.create',
  SOUVENIR_CARD_UPDATE: 'souvenir.card.update',
  SOUVENIR_CARD_PREVIEW: 'souvenir.card.preview',
  SOUVENIR_CARD_SUBMIT_REVIEW: 'souvenir.card.submit_review',
  SOUVENIR_CARD_REVIEW: 'souvenir.card.review',
  SOUVENIR_CARD_PUBLISH: 'souvenir.card.publish',
  SOUVENIR_CARD_REVOKE: 'souvenir.card.revoke',
  SOUVENIR_EMAIL_SEND: 'souvenir.email.send',
  SOUVENIR_EMAIL_RESEND: 'souvenir.email.resend',

  // Quản lý & Gửi Email
  EMAIL_VIEW: 'email.view',
  EMAIL_SEND_MANUAL: 'email.send_manual',
  EMAIL_SEND_BULK: 'email.send_bulk',
});

export const MANDATORY_DEPT_PERMISSIONS = Object.freeze([
  PERMISSIONS.STAFF_VIEW,
  PERMISSIONS.STAFF_GRANT,
]);

export const ALL_PERMISSIONS = Object.freeze(Object.values(PERMISSIONS));

export default PERMISSIONS;
