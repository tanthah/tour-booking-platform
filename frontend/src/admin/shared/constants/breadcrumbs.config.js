import { matchPath } from 'react-router-dom';
import { NAV_GROUPS_BY_KEY } from './navGroups';
import {
  ROUTE_PERMISSIONS,
  SIDEBAR_MENU_ITEMS,
  getFirstAllowedAdminRoute,
} from './routePermissions';

/**
 * Cấu hình Breadcrumb cho các route chi tiết / tạo mới / chỉnh sửa (Q15).
 * Router dùng `<Routes>` khai báo nên sử dụng `matchPath` thay cho `useMatches`.
 */
export const ADMIN_BREADCRUMB_RULES = [
  {
    pattern: '/admin/tours/create',
    group: 'tour',
    parentLabel: 'Quản lý Tour',
    parentTo: '/admin/tours',
    currentLabel: 'Tạo Tour mới',
  },
  {
    pattern: '/admin/tours/edit/:id',
    group: 'tour',
    parentLabel: 'Quản lý Tour',
    parentTo: '/admin/tours',
    currentLabel: 'Cập nhật Tour',
  },
  {
    pattern: '/admin/categories/create',
    group: 'tour',
    parentLabel: 'Quản lý Danh mục',
    parentTo: '/admin/categories',
    currentLabel: 'Tạo Danh mục',
  },
  {
    pattern: '/admin/categories/edit/:id',
    group: 'tour',
    parentLabel: 'Quản lý Danh mục',
    parentTo: '/admin/categories',
    currentLabel: 'Cập nhật Danh mục',
  },
  {
    pattern: '/admin/orders/:id',
    group: 'sales',
    parentLabel: 'Quản lý Đơn hàng',
    parentTo: '/admin/orders',
    currentLabel: 'Chi tiết đơn hàng',
  },
  {
    pattern: '/admin/customers/:id',
    group: 'sales',
    parentLabel: 'Quản lý Khách hàng',
    parentTo: '/admin/customers',
    currentLabel: 'Chi tiết khách hàng',
  },
  {
    pattern: '/admin/coupons/create',
    group: 'sales',
    parentLabel: 'Quản lý Coupon',
    parentTo: '/admin/coupons',
    currentLabel: 'Tạo mã giảm giá',
  },
  {
    pattern: '/admin/coupons/edit/:id',
    group: 'sales',
    parentLabel: 'Quản lý Coupon',
    parentTo: '/admin/coupons',
    currentLabel: 'Cập nhật mã giảm giá',
  },
  {
    pattern: '/admin/payments/:id',
    group: 'finance',
    parentLabel: 'Quản lý Thanh toán',
    parentTo: '/admin/payments',
    currentLabel: 'Chi tiết giao dịch',
  },
  {
    pattern: '/admin/cancellations/:id',
    group: 'finance',
    parentLabel: 'Hủy tour & Hoàn tiền',
    parentTo: '/admin/cancellations',
    currentLabel: 'Chi tiết yêu cầu hủy',
  },
  {
    pattern: '/admin/journeys/:journeyId',
    group: 'operations',
    resolveParent: ({ hasPerm }) =>
      hasPerm?.(ROUTE_PERMISSIONS.journeysMonitor)
        ? { label: 'Giám sát Hành trình', to: '/admin/journeys' }
        : { label: 'Hành trình phụ trách', to: '/admin/my-journeys' },
    currentLabel: 'Điều hành hành trình',
  },
  {
    pattern: '/admin/souvenirs/albums/:albumId',
    group: 'operations',
    parentLabel: 'Thiệp & Album kỷ niệm',
    parentTo: '/admin/souvenirs',
    currentLabel: 'Quản lý Album',
  },
  {
    pattern: '/admin/articles/create',
    group: 'content',
    parentLabel: 'Quản lý Tin tức',
    parentTo: '/admin/articles',
    currentLabel: 'Viết bài mới',
  },
  {
    pattern: '/admin/articles/edit/:id',
    group: 'content',
    parentLabel: 'Quản lý Tin tức',
    parentTo: '/admin/articles',
    currentLabel: 'Chỉnh sửa bài viết',
  },
  {
    pattern: '/admin/departments/:id',
    group: 'people',
    parentLabel: 'Phòng ban',
    parentTo: '/admin/departments',
    currentLabel: 'Chi tiết phòng ban',
  },
];

/**
 * Trả danh sách mục breadcrumb theo pathname (trả [] nếu là trang danh sách cấp 1).
 */
export function resolveAdminBreadcrumb(pathname, options = {}) {
  if (!pathname) return [];

  for (const rule of ADMIN_BREADCRUMB_RULES) {
    if (matchPath({ path: rule.pattern, end: true }, pathname)) {
      const groupObj = NAV_GROUPS_BY_KEY[rule.group];
      const parent =
        typeof rule.resolveParent === 'function'
          ? rule.resolveParent(options)
          : { label: rule.parentLabel, to: rule.parentTo };

      const items = [];
      if (groupObj) {
        items.push({ label: groupObj.label, isGroup: true });
      }
      if (parent?.label) {
        items.push({ label: parent.label, to: parent.to });
      }
      items.push({ label: options.currentLabel || rule.currentLabel });
      return items;
    }
  }

  return [];
}

const ADMIN_EXTRA_HEADER_ROUTES = [
  { pattern: '/admin/change-password', label: 'Đổi mật khẩu' },
  { pattern: '/admin/no-permission', label: 'Chưa được cấp quyền' },
  { pattern: '/admin/forbidden', label: 'Không đủ quyền truy cập' },
];

const SORTED_SIDEBAR_MENU_ITEMS = [...SIDEBAR_MENU_ITEMS].sort(
  (a, b) => b.to.length - a.to.length
);

/**
 * Trả danh sách mục breadcrumb hiển thị trên Header (ví dụ: Trang chủ / Quản lý Khách hàng).
 */
export function resolveHeaderBreadcrumb(pathname, options = {}) {
  const homeTo =
    typeof options.hasPerm === 'function'
      ? getFirstAllowedAdminRoute(options.hasPerm, Boolean(options.isAdmin))
      : '/admin/dashboard';

  if (!pathname || pathname === '/admin' || pathname === '/admin/') {
    return [{ label: 'Trang chủ' }];
  }

  const homeItem = { label: 'Trang chủ', to: homeTo };

  for (const rule of ADMIN_BREADCRUMB_RULES) {
    if (matchPath({ path: rule.pattern, end: true }, pathname)) {
      const parent =
        typeof rule.resolveParent === 'function'
          ? rule.resolveParent(options)
          : { label: rule.parentLabel, to: rule.parentTo };

      const items = [homeItem];
      if (parent?.label) {
        items.push({ label: parent.label, to: parent.to });
      }
      items.push({ label: options.currentLabel || rule.currentLabel });
      return items;
    }
  }

  for (const item of SORTED_SIDEBAR_MENU_ITEMS) {
    if (pathname === item.to || pathname.startsWith(`${item.to}/`)) {
      return [homeItem, { label: item.label }];
    }
  }

  for (const route of ADMIN_EXTRA_HEADER_ROUTES) {
    if (matchPath({ path: route.pattern, end: true }, pathname)) {
      return [homeItem, { label: route.label }];
    }
  }

  return [{ label: 'Trang chủ' }];
}
