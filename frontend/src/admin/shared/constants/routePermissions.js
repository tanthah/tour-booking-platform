/**
 * Bảng cấu hình duy nhất ánh xạ Route quản trị <-> Mã quyền (Bảng 9.3 Đặc tả v2.0)
 * Dùng chung cho cả Sidebar và PermissionGuard (FR-UI-02, FR-UI-03)
 */

export const ROUTE_PERMISSIONS = {
  dashboard: 'dashboard.view',
  tours: ['tour.view', 'tour.create', 'tour.update'],
  toursCreate: 'tour.create',
  toursEdit: 'tour.update',
  categories: 'category.manage',
  orders: ['booking.view', 'booking.manage', 'booking.cancel_review', 'refund.view'],
  reviews: 'review.manage',
  articles: ['article.view', 'article.create', 'article.update'],
  articlesCreate: 'article.create',
  articlesEdit: 'article.update',
  articlesReviewQueue: 'article.review',
  articleCategories: 'article_category.manage',
  journeysMonitor: ['journey.admin', 'journey.assign_guide'],
  myJourneys: ['journey.view', 'journey.manage'],
  journeyDetail: ['journey.view', 'journey.manage', 'journey.admin'],
  guides: 'guide.view',
  souvenirs: ['souvenir.album.view', 'souvenir.card.view'],
  souvenirsReviewQueue: 'souvenir.card.review',
  coupons: ['coupon.view', 'coupon.manage'],
  couponsCreate: 'coupon.manage',
  couponsEdit: 'coupon.manage',
  myTeam: 'staff.view',
  departments: 'department.view',
  staff: 'user.view',
  customers: 'customer.view',
  auditLogs: 'audit.view',
  support: 'support.manage',
  settings: 'settings.manage',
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
