import {
  LayoutDashboard,
  Map,
  ShoppingCart,
  Wallet,
  Route,
  Newspaper,
  Users,
  Settings,
} from 'lucide-react';

export const NAV_GROUPS_STORAGE_KEY = 'tourgo_admin_nav_groups';
export const SIDEBAR_COLLAPSED_STORAGE_KEY = 'tourgo_admin_sidebar_collapsed';

/**
 * Nguồn cấu hình duy nhất cho 8 nhóm chức năng Admin (Q1–Q7, Q15).
 * Dùng chung cho Sidebar, Breadcrumb và Smoke Test RBAC.
 */
export const NAV_GROUPS = [
  { key: 'overview', label: 'Tổng quan', icon: LayoutDashboard, standalone: true },
  { key: 'tour', label: 'Tour', icon: Map },
  { key: 'sales', label: 'Bán hàng & CSKH', icon: ShoppingCart },
  { key: 'finance', label: 'Thanh toán & Hoàn tiền', icon: Wallet },
  { key: 'operations', label: 'Điều hành & Hậu mãi', icon: Route },
  { key: 'content', label: 'Nội dung & Hỗ trợ', icon: Newspaper },
  { key: 'people', label: 'Nhân sự & Phân quyền', icon: Users },
  { key: 'system', label: 'Website & Hệ thống', icon: Settings },
];

export const NAV_GROUPS_BY_KEY = Object.freeze(
  NAV_GROUPS.reduce((acc, group) => {
    acc[group.key] = group;
    return acc;
  }, {})
);

export default NAV_GROUPS;
