import { PERMISSIONS } from './permission-keys';

/**
 * Bảng cấu hình duy nhất ánh xạ Route quản trị <-> Mã quyền (Bảng 9.3 Đặc tả v2.0)
 * Dùng chung cho cả Sidebar và PermissionGuard (FR-UI-02, FR-UI-03)
 */
export const ROUTE_PERMISSIONS = {
  dashboard: PERMISSIONS.DASHBOARD_VIEW,
  tours: [PERMISSIONS.TOUR_VIEW, PERMISSIONS.TOUR_CREATE, PERMISSIONS.TOUR_UPDATE],
  toursCreate: PERMISSIONS.TOUR_CREATE,
  toursEdit: PERMISSIONS.TOUR_UPDATE,
  categories: PERMISSIONS.CATEGORY_MANAGE,
  orders: [
    PERMISSIONS.BOOKING_VIEW,
    PERMISSIONS.BOOKING_MANAGE,
    PERMISSIONS.BOOKING_CANCEL_REVIEW,
    PERMISSIONS.REFUND_VIEW,
  ],
  payments: PERMISSIONS.PAYMENT_VIEW,
  cancellations: [
    PERMISSIONS.BOOKING_CANCEL_REVIEW,
    PERMISSIONS.REFUND_VIEW,
    PERMISSIONS.REFUND_APPROVE,
    PERMISSIONS.REFUND_PROCESS,
  ],
  reviews: PERMISSIONS.REVIEW_MANAGE,
  articles: [PERMISSIONS.ARTICLE_VIEW, PERMISSIONS.ARTICLE_CREATE, PERMISSIONS.ARTICLE_UPDATE],
  articlesCreate: PERMISSIONS.ARTICLE_CREATE,
  articlesEdit: PERMISSIONS.ARTICLE_UPDATE,
  articlesReviewQueue: PERMISSIONS.ARTICLE_REVIEW,
  articleCategories: PERMISSIONS.ARTICLE_CATEGORY_MANAGE,
  journeysMonitor: [PERMISSIONS.JOURNEY_ADMIN, PERMISSIONS.JOURNEY_ASSIGN_GUIDE],
  myJourneys: [PERMISSIONS.JOURNEY_VIEW, PERMISSIONS.JOURNEY_MANAGE],
  journeyDetail: [PERMISSIONS.JOURNEY_VIEW, PERMISSIONS.JOURNEY_MANAGE, PERMISSIONS.JOURNEY_ADMIN],
  guides: PERMISSIONS.GUIDE_VIEW,
  souvenirs: [PERMISSIONS.SOUVENIR_ALBUM_VIEW, PERMISSIONS.SOUVENIR_CARD_VIEW],
  souvenirsReviewQueue: PERMISSIONS.SOUVENIR_CARD_REVIEW,
  coupons: [PERMISSIONS.COUPON_VIEW, PERMISSIONS.COUPON_MANAGE],
  couponsCreate: PERMISSIONS.COUPON_MANAGE,
  couponsEdit: PERMISSIONS.COUPON_MANAGE,
  myTeam: PERMISSIONS.STAFF_VIEW,
  departments: PERMISSIONS.DEPARTMENT_VIEW,
  staff: PERMISSIONS.USER_VIEW,
  customers: PERMISSIONS.CUSTOMER_VIEW,
  auditLogs: PERMISSIONS.AUDIT_VIEW,
  support: PERMISSIONS.SUPPORT_MANAGE,
  settings: PERMISSIONS.SETTINGS_MANAGE,
};

/**
 * Danh sách menu Sidebar (render 100% từ cấu hình quyền — không còn isStaff || và đã gỡ Roles.jsx)
 */
export const SIDEBAR_MENU_ITEMS = [
  {
    key: 'dashboard',
    label: 'Tổng quan',
    to: '/admin/dashboard',
    icon: 'LayoutDashboard',
    required: ROUTE_PERMISSIONS.dashboard,
  },
  {
    key: 'tours',
    label: 'Quản lý Tour',
    to: '/admin/tours',
    icon: 'Map',
    required: ROUTE_PERMISSIONS.tours,
  },
  {
    key: 'categories',
    label: 'Quản lý Danh mục',
    to: '/admin/categories',
    icon: 'Grid',
    required: ROUTE_PERMISSIONS.categories,
  },
  {
    key: 'articles',
    label: 'Quản lý Tin tức',
    to: '/admin/articles',
    icon: 'FileText',
    required: ROUTE_PERMISSIONS.articles,
  },
  {
    key: 'articlesReviewQueue',
    label: 'Hàng đợi duyệt bài',
    to: '/admin/articles/review-queue',
    icon: 'Inbox',
    required: ROUTE_PERMISSIONS.articlesReviewQueue,
  },
  {
    key: 'articleCategories',
    label: 'Danh mục Tin tức',
    to: '/admin/article-categories',
    icon: 'Grid',
    required: ROUTE_PERMISSIONS.articleCategories,
  },
  {
    key: 'orders',
    label: 'Quản lý Đơn hàng',
    to: '/admin/orders',
    icon: 'ShoppingBag',
    required: ROUTE_PERMISSIONS.orders,
  },
  {
    key: 'payments',
    label: 'Quản lý Thanh toán',
    to: '/admin/payments',
    icon: 'CreditCard',
    required: ROUTE_PERMISSIONS.payments,
  },
  {
    key: 'cancellations',
    label: 'Hủy tour & Hoàn tiền',
    to: '/admin/cancellations',
    icon: 'RotateCcw',
    required: ROUTE_PERMISSIONS.cancellations,
  },
  {
    key: 'customers',
    label: 'Quản lý Khách hàng',
    to: '/admin/customers',
    icon: 'UserCheck',
    required: ROUTE_PERMISSIONS.customers,
  },
  {
    key: 'reviews',
    label: 'Quản lý Đánh giá',
    to: '/admin/reviews',
    icon: 'MessageSquare',
    required: ROUTE_PERMISSIONS.reviews,
  },
  {
    key: 'journeysMonitor',
    label: 'Giám sát Hành trình',
    to: '/admin/journeys',
    icon: 'Navigation',
    required: ROUTE_PERMISSIONS.journeysMonitor,
  },
  {
    key: 'myJourneys',
    label: 'Hành trình phụ trách',
    to: '/admin/my-journeys',
    icon: 'Compass',
    required: ROUTE_PERMISSIONS.myJourneys,
  },
  {
    key: 'guides',
    label: 'Hướng dẫn viên',
    to: '/admin/guides',
    icon: 'Flag',
    required: ROUTE_PERMISSIONS.guides,
  },
  {
    key: 'souvenirs',
    label: 'Thiệp & Album kỷ niệm',
    to: '/admin/souvenirs',
    icon: 'Camera',
    required: ROUTE_PERMISSIONS.souvenirs,
  },
  {
    key: 'souvenirsReviewQueue',
    label: 'Hộp duyệt Thiệp',
    to: '/admin/souvenirs/review-queue',
    icon: 'Sparkles',
    required: ROUTE_PERMISSIONS.souvenirsReviewQueue,
  },
  {
    key: 'coupons',
    label: 'Quản lý Coupon',
    to: '/admin/coupons',
    icon: 'Ticket',
    required: ROUTE_PERMISSIONS.coupons,
  },
  {
    key: 'myTeam',
    label: 'Nhóm của tôi',
    to: '/admin/my-team',
    icon: 'UserCog',
    required: ROUTE_PERMISSIONS.myTeam,
  },
  {
    key: 'departments',
    label: 'Phòng ban',
    to: '/admin/departments',
    icon: 'Building2',
    required: ROUTE_PERMISSIONS.departments,
  },
  {
    key: 'staff',
    label: 'Quản lý Nhân viên',
    to: '/admin/staff',
    icon: 'Users',
    required: ROUTE_PERMISSIONS.staff,
  },
  {
    key: 'auditLogs',
    label: 'Nhật ký hệ thống',
    to: '/admin/audit-logs',
    icon: 'ClipboardList',
    required: ROUTE_PERMISSIONS.auditLogs,
  },
  {
    key: 'support',
    label: 'Trang thông tin & Hỗ trợ',
    to: '/admin/support',
    icon: 'HelpCircle',
    required: ROUTE_PERMISSIONS.support,
  },
  {
    key: 'banners',
    label: 'Banner Trang Chủ',
    to: '/admin/homepage/banners',
    icon: 'Image',
    required: ROUTE_PERMISSIONS.settings,
  },
  {
    key: 'destinations',
    label: 'Điểm đến Trang Chủ',
    to: '/admin/homepage/destinations',
    icon: 'MapPin',
    required: ROUTE_PERMISSIONS.settings,
  },
  {
    key: 'settings',
    label: 'Quản lý chung',
    to: '/admin/settings',
    icon: 'Settings',
    required: ROUTE_PERMISSIONS.settings,
  },
];

/**
 * Tìm route quản trị đầu tiên mà người dùng có quyền truy cập
 */
export function getFirstAllowedAdminRoute(hasPerm, isAdmin = false) {
  if (isAdmin) return '/admin/dashboard';
  const found = SIDEBAR_MENU_ITEMS.find((item) => hasPerm(item.required));
  return found ? found.to : '/admin/no-permission';
}
