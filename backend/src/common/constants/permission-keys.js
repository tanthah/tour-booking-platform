/**
 * Danh mục mã quyền (Permission Codes) & Siêu dữ liệu
 * Nguồn chuẩn duy nhất của Backend — giữ nguyên định dạng dấu chấm (dot notation)
 */

const PERMISSION_LEVELS = {
  ADMIN_ONLY: 'ADMIN_ONLY',
  HEAD_ONLY: 'HEAD_ONLY',
  DELEGABLE: 'DELEGABLE',
};

const PERMISSIONS = {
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

  // Quản lý Khách hàng (tách riêng từ v2.0)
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

  // Quản lý Hành trình Tour (Tour Journey Tracking)
  JOURNEY_VIEW: 'journey.view',
  JOURNEY_MANAGE: 'journey.manage',
  JOURNEY_ADMIN: 'journey.admin',
  JOURNEY_ASSIGN_GUIDE: 'journey.assign_guide',

  // Quản lý Hướng dẫn viên (GĐ10)
  GUIDE_VIEW: 'guide.view',
  GUIDE_MANAGE: 'guide.manage',

  // Quản lý Thiệp điện tử & Album kỷ niệm chuyến đi (Souvenir Card & Album)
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

  // Quản lý & Gửi Email thủ công / chiến dịch
  EMAIL_VIEW: 'email.view',
  EMAIL_SEND_MANUAL: 'email.send_manual',
  EMAIL_SEND_BULK: 'email.send_bulk',
};

const { ADMIN_ONLY, HEAD_ONLY, DELEGABLE } = PERMISSION_LEVELS;

/**
 * Siêu dữ liệu từng mã quyền: group, label, level, optIn, requirer
 */
const PERMISSION_META = {
  // Dashboard
  [PERMISSIONS.DASHBOARD_VIEW]: { group: 'Dashboard', label: 'Xem Dashboard tổng quan', level: DELEGABLE, optIn: false, requires: [] },
  [PERMISSIONS.DASHBOARD_REVENUE]: { group: 'Dashboard', label: 'Xem số liệu doanh thu', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.DASHBOARD_VIEW] },

  // Tour
  [PERMISSIONS.TOUR_VIEW]: { group: 'Tour', label: 'Xem danh sách & chi tiết Tour', level: DELEGABLE, optIn: false, requires: [] },
  [PERMISSIONS.TOUR_CREATE]: { group: 'Tour', label: 'Tạo Tour mới', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.TOUR_VIEW] },
  [PERMISSIONS.TOUR_UPDATE]: { group: 'Tour', label: 'Cập nhật Tour & trạng thái', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.TOUR_VIEW] },
  [PERMISSIONS.TOUR_DELETE]: { group: 'Tour', label: 'Xóa Tour', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.TOUR_VIEW] },

  // Schedule
  [PERMISSIONS.SCHEDULE_VIEW]: { group: 'Schedule', label: 'Xem lịch khởi hành', level: DELEGABLE, optIn: false, requires: [] },
  [PERMISSIONS.SCHEDULE_CREATE]: { group: 'Schedule', label: 'Tạo đợt khởi hành', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.SCHEDULE_VIEW] },
  [PERMISSIONS.SCHEDULE_UPDATE]: { group: 'Schedule', label: 'Cập nhật lịch khởi hành', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.SCHEDULE_VIEW] },
  [PERMISSIONS.SCHEDULE_DELETE]: { group: 'Schedule', label: 'Xóa đợt khởi hành', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.SCHEDULE_VIEW] },

  // Category
  [PERMISSIONS.CATEGORY_MANAGE]: { group: 'Category', label: 'Toàn quyền danh mục Tour', level: DELEGABLE, optIn: false, requires: [] },

  // Booking
  [PERMISSIONS.BOOKING_VIEW]: { group: 'Booking', label: 'Xem danh sách & chi tiết đơn hàng', level: DELEGABLE, optIn: false, requires: [] },
  [PERMISSIONS.BOOKING_MANAGE]: { group: 'Booking', label: 'Cập nhật trạng thái đơn hàng & xác nhận cọc', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.BOOKING_VIEW] },
  [PERMISSIONS.BOOKING_CANCEL_REVIEW]: { group: 'Booking', label: 'Tiếp nhận & kiểm tra yêu cầu hủy tour', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.BOOKING_VIEW] },

  // Review
  [PERMISSIONS.REVIEW_MANAGE]: { group: 'Review', label: 'Quản lý & phản hồi đánh giá Tour', level: DELEGABLE, optIn: false, requires: [] },

  // Support
  [PERMISSIONS.SUPPORT_MANAGE]: { group: 'Support', label: 'Quản lý trang thông tin, FAQ & liên hệ hỗ trợ', level: DELEGABLE, optIn: false, requires: [] },

  // Customer
  [PERMISSIONS.CUSTOMER_VIEW]: { group: 'Customer', label: 'Xem danh sách & lịch sử đặt tour của khách hàng', level: DELEGABLE, optIn: false, requires: [] },

  // Payment & Refund
  [PERMISSIONS.PAYMENT_VIEW]: { group: 'Payment', label: 'Xem danh sách & chi tiết giao dịch thanh toán', level: DELEGABLE, optIn: false, requires: [] },
  [PERMISSIONS.REFUND_VIEW]: { group: 'Refund', label: 'Xem danh sách & tiến trình hoàn tiền', level: DELEGABLE, optIn: false, requires: [] },
  [PERMISSIONS.REFUND_APPROVE]: { group: 'Refund', label: 'Phê duyệt yêu cầu hủy & số tiền hoàn', level: HEAD_ONLY, optIn: true, requires: [PERMISSIONS.REFUND_VIEW] },
  [PERMISSIONS.REFUND_PROCESS]: { group: 'Refund', label: 'Thực hiện chi hoàn tiền qua cổng thanh toán', level: HEAD_ONLY, optIn: true, requires: [PERMISSIONS.REFUND_VIEW] },

  // Coupon
  [PERMISSIONS.COUPON_VIEW]: { group: 'Coupon', label: 'Xem danh sách coupon & báo cáo', level: DELEGABLE, optIn: false, requires: [] },
  [PERMISSIONS.COUPON_MANAGE]: { group: 'Coupon', label: 'Tạo, sửa, xóa, phát hành lô coupon', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.COUPON_VIEW] },

  // Article
  [PERMISSIONS.ARTICLE_VIEW]: { group: 'Article', label: 'Xem danh sách & chi tiết bài viết', level: DELEGABLE, optIn: false, requires: [] },
  [PERMISSIONS.ARTICLE_CREATE]: { group: 'Article', label: 'Tạo bài viết mới', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.ARTICLE_VIEW] },
  [PERMISSIONS.ARTICLE_UPDATE]: { group: 'Article', label: 'Sửa nội dung bài viết', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.ARTICLE_VIEW] },
  [PERMISSIONS.ARTICLE_REVIEW]: { group: 'Article', label: 'Duyệt / Yêu cầu chỉnh sửa bài viết', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.ARTICLE_VIEW] },
  [PERMISSIONS.ARTICLE_PUBLISH]: { group: 'Article', label: 'Xuất bản bài viết đã duyệt', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.ARTICLE_VIEW] },
  [PERMISSIONS.ARTICLE_MANAGE]: { group: 'Article', label: 'Phân công, lưu trữ, quản lý bài nổi bật', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.ARTICLE_VIEW] },
  [PERMISSIONS.ARTICLE_CATEGORY_MANAGE]: { group: 'ArticleCategory', label: 'Toàn quyền danh mục tin tức', level: DELEGABLE, optIn: false, requires: [] },

  // Media
  [PERMISSIONS.UPLOAD_IMAGE]: { group: 'Media', label: 'Tải lên hình ảnh tour/tin tức', level: DELEGABLE, optIn: false, requires: [] },

  // Journey
  [PERMISSIONS.JOURNEY_VIEW]: { group: 'Journey', label: 'Xem hành trình tour được phân công', level: DELEGABLE, optIn: false, requires: [] },
  [PERMISSIONS.JOURNEY_MANAGE]: { group: 'Journey', label: 'Bắt đầu, kết thúc & cập nhật điểm dừng hành trình', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.JOURNEY_VIEW] },
  [PERMISSIONS.JOURNEY_ADMIN]: { group: 'Journey', label: 'Giám sát & can thiệp tất cả hành trình', level: HEAD_ONLY, optIn: false, requires: [] },
  [PERMISSIONS.JOURNEY_ASSIGN_GUIDE]: { group: 'Journey', label: 'Phân công hướng dẫn viên cho hành trình', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.JOURNEY_VIEW] },

  // Guide (GĐ10)
  [PERMISSIONS.GUIDE_VIEW]: { group: 'Guide', label: 'Xem danh sách & lịch rảnh Hướng dẫn viên', level: DELEGABLE, optIn: false, requires: [] },
  [PERMISSIONS.GUIDE_MANAGE]: { group: 'Guide', label: 'Quản lý hồ sơ & gắn cờ Hướng dẫn viên', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.GUIDE_VIEW] },

  // Souvenir
  [PERMISSIONS.SOUVENIR_ALBUM_VIEW]: { group: 'Souvenir', label: 'Xem danh sách và chi tiết Album', level: DELEGABLE, optIn: false, requires: [] },
  [PERMISSIONS.SOUVENIR_ALBUM_CREATE]: { group: 'Souvenir', label: 'Tạo Album cho đợt khởi hành', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.SOUVENIR_ALBUM_VIEW] },
  [PERMISSIONS.SOUVENIR_ALBUM_UPDATE]: { group: 'Souvenir', label: 'Cập nhật thông tin Album', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.SOUVENIR_ALBUM_VIEW] },
  [PERMISSIONS.SOUVENIR_ALBUM_DELETE]: { group: 'Souvenir', label: 'Xóa hoặc lưu trữ Album', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.SOUVENIR_ALBUM_VIEW] },
  [PERMISSIONS.SOUVENIR_PHOTO_UPLOAD]: { group: 'Souvenir', label: 'Tải ảnh lên Album', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.SOUVENIR_ALBUM_VIEW] },
  [PERMISSIONS.SOUVENIR_PHOTO_DELETE]: { group: 'Souvenir', label: 'Xóa ảnh khỏi Album', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.SOUVENIR_ALBUM_VIEW] },
  [PERMISSIONS.SOUVENIR_PHOTO_ASSIGN]: { group: 'Souvenir', label: 'Gắn ảnh riêng cho hành khách', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.SOUVENIR_ALBUM_VIEW] },
  [PERMISSIONS.SOUVENIR_CARD_VIEW]: { group: 'Souvenir', label: 'Xem danh sách thiệp điện tử', level: DELEGABLE, optIn: false, requires: [] },
  [PERMISSIONS.SOUVENIR_CARD_CREATE]: { group: 'Souvenir', label: 'Tạo thiệp điện tử cho hành khách', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.SOUVENIR_CARD_VIEW] },
  [PERMISSIONS.SOUVENIR_CARD_UPDATE]: { group: 'Souvenir', label: 'Biên tập nội dung và ảnh bìa thiệp', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.SOUVENIR_CARD_VIEW] },
  [PERMISSIONS.SOUVENIR_CARD_PREVIEW]: { group: 'Souvenir', label: 'Xem trước thiệp điện tử', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.SOUVENIR_CARD_VIEW] },
  [PERMISSIONS.SOUVENIR_CARD_SUBMIT_REVIEW]: { group: 'Souvenir', label: 'Gửi thiệp chờ duyệt', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.SOUVENIR_CARD_VIEW] },
  [PERMISSIONS.SOUVENIR_CARD_REVIEW]: { group: 'Souvenir', label: 'Duyệt hoặc yêu cầu chỉnh sửa thiệp', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.SOUVENIR_CARD_VIEW] },
  [PERMISSIONS.SOUVENIR_CARD_PUBLISH]: { group: 'Souvenir', label: 'Phát hành thiệp cho khách hàng', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.SOUVENIR_CARD_VIEW] },
  [PERMISSIONS.SOUVENIR_CARD_REVOKE]: { group: 'Souvenir', label: 'Thu hồi thiệp đã phát hành', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.SOUVENIR_CARD_VIEW] },
  [PERMISSIONS.SOUVENIR_EMAIL_SEND]: { group: 'Souvenir', label: 'Gửi email thông báo thiệp cho khách', level: DELEGABLE, optIn: false, requires: [] },
  [PERMISSIONS.SOUVENIR_EMAIL_RESEND]: { group: 'Souvenir', label: 'Gửi lại email khi thất bại', level: DELEGABLE, optIn: false, requires: [] },

  // Email Composer & Delivery Logs
  [PERMISSIONS.EMAIL_VIEW]: { group: 'Email', label: 'Xem lịch sử chiến dịch & nhật ký gửi email', level: DELEGABLE, optIn: false, requires: [] },
  [PERMISSIONS.EMAIL_SEND_MANUAL]: { group: 'Email', label: 'Soạn & gửi email thủ công (dưới ngưỡng hàng loạt)', level: DELEGABLE, optIn: false, requires: [PERMISSIONS.EMAIL_VIEW] },
  [PERMISSIONS.EMAIL_SEND_BULK]: { group: 'Email', label: 'Gửi chiến dịch email hàng loạt vượt ngưỡng quy định', level: HEAD_ONLY, optIn: true, requires: [PERMISSIONS.EMAIL_SEND_MANUAL] },

  // Team Management (Trưởng phòng - HEAD_ONLY)
  [PERMISSIONS.STAFF_VIEW]: { group: 'Team', label: 'Xem nhân viên cùng phòng và quyền của họ', level: HEAD_ONLY, optIn: false, requires: [] },
  [PERMISSIONS.STAFF_GRANT]: { group: 'Team', label: 'Cấp và thu hồi quyền cho nhân viên cùng phòng', level: HEAD_ONLY, optIn: false, requires: [PERMISSIONS.STAFF_VIEW] },
  [PERMISSIONS.STAFF_CREATE]: { group: 'Team', label: 'Tạo tài khoản nhân viên mới cho phòng mình', level: HEAD_ONLY, optIn: true, requires: [PERMISSIONS.STAFF_VIEW] },

  // System Admin Only (7 mã ADMIN_ONLY)
  [PERMISSIONS.DEPARTMENT_VIEW]: { group: 'Department', label: 'Xem danh sách & chi tiết phòng ban', level: ADMIN_ONLY, optIn: false, requires: [] },
  [PERMISSIONS.DEPARTMENT_MANAGE]: { group: 'Department', label: 'Quản lý phòng ban, trần quyền, Trưởng phòng & gán nhân sự', level: ADMIN_ONLY, optIn: false, requires: [PERMISSIONS.DEPARTMENT_VIEW] },
  [PERMISSIONS.USER_VIEW]: { group: 'User', label: 'Xem danh sách & chi tiết tài khoản nhân viên', level: ADMIN_ONLY, optIn: false, requires: [] },
  [PERMISSIONS.USER_MANAGE]: { group: 'User', label: 'Tạo tài khoản nhân viên, khóa/mở khóa tài khoản', level: ADMIN_ONLY, optIn: false, requires: [PERMISSIONS.USER_VIEW] },
  [PERMISSIONS.ROLE_MANAGE]: { group: 'Role', label: 'Quản lý vai trò hệ thống', level: ADMIN_ONLY, optIn: false, requires: [] },
  [PERMISSIONS.SETTINGS_MANAGE]: { group: 'Settings', label: 'Thay đổi cấu hình hệ thống & giao diện trang chủ', level: ADMIN_ONLY, optIn: false, requires: [] },
  [PERMISSIONS.AUDIT_VIEW]: { group: 'Audit', label: 'Xem nhật ký kiểm toán hệ thống', level: ADMIN_ONLY, optIn: false, requires: [] },
};

const ALL_PERMISSIONS = Object.values(PERMISSIONS);

const ADMIN_ONLY_PERMISSIONS = ALL_PERMISSIONS.filter(
  (code) => PERMISSION_META[code]?.level === ADMIN_ONLY
);

const HEAD_ONLY_PERMISSIONS = ALL_PERMISSIONS.filter(
  (code) => PERMISSION_META[code]?.level === HEAD_ONLY
);

const HEAD_OPT_IN_PERMISSIONS = ALL_PERMISSIONS.filter(
  (code) => PERMISSION_META[code]?.level === HEAD_ONLY && PERMISSION_META[code]?.optIn === true
);

// Mã quyền luôn bắt buộc có trong trần mọi phòng ban (FR-DP-05)
const MANDATORY_DEPT_PERMISSIONS = [PERMISSIONS.STAFF_VIEW, PERMISSIONS.STAFF_GRANT];

const GROUP_DEFINITIONS = [
  { module: 'Dashboard', name: 'Tổng quan (Dashboard)' },
  { module: 'Tour', name: 'Quản lý Tour' },
  { module: 'Schedule', name: 'Lịch khởi hành' },
  { module: 'Category', name: 'Danh mục Tour' },
  { module: 'Booking', name: 'Đơn hàng (Booking)' },
  { module: 'Review', name: 'Đánh giá Tour' },
  { module: 'Support', name: 'Thông tin & Hỗ trợ' },
  { module: 'Customer', name: 'Khách hàng' },
  { module: 'Payment', name: 'Thanh toán' },
  { module: 'Refund', name: 'Hoàn tiền' },
  { module: 'Coupon', name: 'Mã giảm giá' },
  { module: 'Article', name: 'Tin tức / Bài viết' },
  { module: 'ArticleCategory', name: 'Danh mục Tin tức' },
  { module: 'Media', name: 'Tải lên hình ảnh' },
  { module: 'Journey', name: 'Hành trình Tour' },
  { module: 'Guide', name: 'Hướng dẫn viên' },
  { module: 'Souvenir', name: 'Thiệp điện tử & Album kỷ niệm' },
  { module: 'Email', name: 'Quản lý & Gửi Email' },
  { module: 'Team', name: 'Nhóm của tôi (Trưởng phòng)' },
  { module: 'Department', name: 'Phòng ban (Chỉ Admin)' },
  { module: 'User', name: 'Tài khoản Nhân viên (Chỉ Admin)' },
  { module: 'Role', name: 'Vai trò hệ thống (Chỉ Admin)' },
  { module: 'Settings', name: 'Cài đặt hệ thống (Chỉ Admin)' },
  { module: 'Audit', name: 'Nhật ký hệ thống (Chỉ Admin)' },
];

// Nhóm các quyền theo module kèm metadata để hiển thị trên UI Admin / Trưởng phòng
const PERMISSION_GROUPS = GROUP_DEFINITIONS.map((g) => ({
  module: g.module,
  name: g.name,
  permissions: ALL_PERMISSIONS.filter((code) => PERMISSION_META[code]?.group === g.module).map(
    (code) => ({
      code,
      name: PERMISSION_META[code].label,
      label: PERMISSION_META[code].label,
      level: PERMISSION_META[code].level,
      optIn: PERMISSION_META[code].optIn,
      requires: PERMISSION_META[code].requires,
    })
  ),
})).filter((g) => g.permissions.length > 0);

module.exports = {
  PERMISSIONS,
  ALL_PERMISSIONS,
  PERMISSION_LEVELS,
  PERMISSION_META,
  PERMISSION_GROUPS,
  ADMIN_ONLY_PERMISSIONS,
  HEAD_ONLY_PERMISSIONS,
  HEAD_OPT_IN_PERMISSIONS,
  MANDATORY_DEPT_PERMISSIONS,
};
