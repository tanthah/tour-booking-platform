import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Sidebar from '../layouts/Sidebar';
import Header from '../layouts/Header';
import { AuthContext } from '../app/providers';
import { PERMISSIONS as P } from '../shared/constants/permission-keys';
import { NAV_GROUPS_STORAGE_KEY } from '../shared/constants/navGroups';
import {
  resolveAdminBreadcrumb,
  resolveHeaderBreadcrumb,
} from '../shared/constants/breadcrumbs.config';

vi.mock('../features/notifications/components/NotificationBell', () => ({
  default: () => <div data-testid="notification-bell" />,
}));

// Tập quyền khớp chính xác `backend/src/infrastructure/database/seeds/seedAuthorization.js`
const DEPT_PERMS = {
  product: [
    P.TOUR_VIEW, P.TOUR_CREATE, P.TOUR_UPDATE, P.TOUR_DELETE,
    P.SCHEDULE_VIEW, P.SCHEDULE_CREATE, P.SCHEDULE_UPDATE, P.SCHEDULE_DELETE,
    P.CATEGORY_MANAGE, P.UPLOAD_IMAGE, P.STAFF_VIEW, P.STAFF_GRANT,
  ],
  sales_cs: [
    P.BOOKING_VIEW, P.BOOKING_MANAGE, P.BOOKING_CANCEL_REVIEW,
    P.REVIEW_MANAGE, P.SUPPORT_MANAGE, P.CUSTOMER_VIEW,
    P.PAYMENT_VIEW, P.REFUND_VIEW, P.COUPON_VIEW, P.COUPON_MANAGE,
    P.TOUR_VIEW, P.SCHEDULE_VIEW, P.DASHBOARD_VIEW, P.STAFF_VIEW, P.STAFF_GRANT,
  ],
  content: [
    P.ARTICLE_VIEW, P.ARTICLE_CREATE, P.ARTICLE_UPDATE, P.ARTICLE_REVIEW,
    P.ARTICLE_PUBLISH, P.ARTICLE_MANAGE, P.ARTICLE_CATEGORY_MANAGE,
    P.SUPPORT_MANAGE, P.UPLOAD_IMAGE, P.COUPON_VIEW, P.COUPON_MANAGE,
    P.TOUR_VIEW, P.STAFF_VIEW, P.STAFF_GRANT,
  ],
  operations: [
    P.JOURNEY_VIEW, P.JOURNEY_MANAGE, P.JOURNEY_ADMIN, P.JOURNEY_ASSIGN_GUIDE,
    P.GUIDE_VIEW, P.GUIDE_MANAGE,
    P.SOUVENIR_ALBUM_VIEW, P.SOUVENIR_CARD_VIEW, P.SOUVENIR_CARD_REVIEW,
    P.SCHEDULE_VIEW, P.TOUR_VIEW, P.BOOKING_VIEW, P.UPLOAD_IMAGE,
    P.STAFF_VIEW, P.STAFF_GRANT,
  ],
  finance: [
    P.PAYMENT_VIEW, P.REFUND_VIEW, P.BOOKING_VIEW,
    P.DASHBOARD_VIEW, P.DASHBOARD_REVENUE, P.STAFF_VIEW, P.STAFF_GRANT,
  ],
};

function renderSidebar(user, initialPath = '/admin/dashboard') {
  const authValue = {
    user,
    loading: false,
    permissionNotice: null,
    dismissNotice: vi.fn(),
    refreshAuth: vi.fn(),
    updateLocalUser: vi.fn(),
    logout: vi.fn(),
  };

  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthContext.Provider value={authValue}>
        <Sidebar />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

function getVisibleGroupKeys(container) {
  const keys = [];
  if (container.querySelector('.sidebar-group--standalone')) {
    keys.push('overview');
  }
  container.querySelectorAll('[data-group-key]').forEach((el) => {
    keys.push(el.getAttribute('data-group-key'));
  });
  return keys;
}

describe('Sidebar 8 nhóm × Ma trận RBAC (seedAuthorization.js)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('Admin sees all 8 groups, all 26 menu links, and TourGo brand', () => {
    const { container } = renderSidebar({ role: { code: 'admin' }, permissions: [] });
    expect(screen.getByText('TourGo')).toBeInTheDocument();
    expect(getVisibleGroupKeys(container)).toEqual([
      'overview', 'tour', 'sales', 'finance', 'operations', 'content', 'people', 'system',
    ]);
    expect(screen.getAllByRole('link')).toHaveLength(26);
    expect(screen.getByRole('link', { name: 'Quản lý Email' })).toHaveAttribute('href', '/admin/emails');
    expect(screen.getByRole('link', { name: 'Quản lý Banner' })).toHaveAttribute(
      'href',
      '/admin/homepage/banners'
    );
  });

  it('Staff with email.view sees system group and Quản lý Email link', () => {
    const { container } = renderSidebar({
      role: { code: 'staff' },
      position: 'MEMBER',
      department: { code: 'sales_cs' },
      permissions: [P.EMAIL_VIEW],
    });
    expect(getVisibleGroupKeys(container)).toEqual(['system']);
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Quản lý Email' })).toBeInTheDocument();
  });

  it.each([
    ['product', ['tour', 'people'], ['tour']],
    ['sales_cs', ['overview', 'tour', 'sales', 'finance', 'content', 'people'], ['overview', 'tour', 'sales', 'finance', 'content']],
    ['content', ['tour', 'sales', 'content', 'people'], ['tour', 'sales', 'content']],
    ['operations', ['tour', 'sales', 'operations', 'people'], ['tour', 'sales', 'operations']],
    ['finance', ['overview', 'sales', 'finance', 'people'], ['overview', 'sales', 'finance']],
  ])('Department %s HEAD and MEMBER see exact allowed groups', (deptCode, headGroups, memberGroups) => {
    const headResult = renderSidebar({
      role: { code: 'staff' },
      position: 'HEAD',
      department: { code: deptCode },
      permissions: DEPT_PERMS[deptCode],
    });
    expect(getVisibleGroupKeys(headResult.container)).toEqual(headGroups);
    headResult.unmount();

    const memberPerms = DEPT_PERMS[deptCode].filter(
      (p) => p !== P.STAFF_VIEW && p !== P.STAFF_GRANT
    );
    const memberResult = renderSidebar({
      role: { code: 'staff' },
      position: 'MEMBER',
      department: { code: deptCode },
      permissions: memberPerms,
    });
    expect(getVisibleGroupKeys(memberResult.container)).toEqual(memberGroups);
    memberResult.unmount();
  });

  it('0-permission staff sees 0 groups and 0 links', () => {
    const { container } = renderSidebar({
      role: { code: 'staff' },
      position: 'MEMBER',
      department: { code: 'product' },
      permissions: [],
    });
    expect(getVisibleGroupKeys(container)).toEqual([]);
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });

  it('toggles group open/closed and persists to localStorage without touching token', () => {
    renderSidebar({ role: { code: 'admin' }, permissions: [] }, '/admin/dashboard');

    const tourToggle = screen.getByRole('button', { name: 'Tour' });
    expect(screen.getByRole('link', { name: 'Quản lý Tour' })).toBeInTheDocument();

    fireEvent.click(tourToggle);
    expect(screen.queryByRole('link', { name: 'Quản lý Tour' })).not.toBeInTheDocument();

    const saved = JSON.parse(window.localStorage.getItem(NAV_GROUPS_STORAGE_KEY));
    expect(saved.tour).toBe(false);
  });

  it('activates only exact child NavLink on overlapping prefix routes (/souvenirs & /articles)', () => {
    const first = renderSidebar(
      { role: { code: 'admin' }, permissions: [] },
      '/admin/souvenirs/review-queue'
    );
    expect(screen.getByRole('link', { name: 'Hộp duyệt Thiệp' })).toHaveClass('active');
    expect(screen.getByRole('link', { name: 'Thiệp & Album kỷ niệm' })).not.toHaveClass('active');
    first.unmount();

    renderSidebar(
      { role: { code: 'admin' }, permissions: [] },
      '/admin/articles/review-queue'
    );
    expect(screen.getByRole('link', { name: 'Hàng đợi duyệt bài' })).toHaveClass('active');
    expect(screen.getByRole('link', { name: 'Quản lý Tin tức' })).not.toHaveClass('active');
  });

  it('resolves breadcrumbs with non-clickable group label (Q15) and permission-aware journey parent', () => {
    expect(resolveAdminBreadcrumb('/admin/departments/abc123')).toEqual([
      { label: 'Nhân sự & Phân quyền', isGroup: true },
      { label: 'Phòng ban', to: '/admin/departments' },
      { label: 'Chi tiết phòng ban' },
    ]);

    expect(
      resolveAdminBreadcrumb('/admin/journeys/j1', { hasPerm: () => false })
    ).toEqual([
      { label: 'Điều hành & Hậu mãi', isGroup: true },
      { label: 'Hành trình phụ trách', to: '/admin/my-journeys' },
      { label: 'Điều hành hành trình' },
    ]);

    expect(resolveAdminBreadcrumb('/admin/tours')).toEqual([]);
  });

  it('resolves header breadcrumbs starting with Trang chủ for list, detail, and extra routes', () => {
    expect(resolveHeaderBreadcrumb('/admin/customers')).toEqual([
      { label: 'Trang chủ', to: '/admin/dashboard' },
      { label: 'Quản lý Khách hàng' },
    ]);

    expect(resolveHeaderBreadcrumb('/admin/souvenirs/review-queue')).toEqual([
      { label: 'Trang chủ', to: '/admin/dashboard' },
      { label: 'Hộp duyệt Thiệp' },
    ]);

    expect(resolveHeaderBreadcrumb('/admin/customers/cust-1')).toEqual([
      { label: 'Trang chủ', to: '/admin/dashboard' },
      { label: 'Quản lý Khách hàng', to: '/admin/customers' },
      { label: 'Chi tiết khách hàng' },
    ]);

    expect(
      resolveHeaderBreadcrumb('/admin/change-password', {
        hasPerm: (req) => {
          const list = Array.isArray(req) ? req : [req];
          return list.includes(P.PAYMENT_VIEW);
        },
        isAdmin: false,
      })
    ).toEqual([
      { label: 'Trang chủ', to: '/admin/payments' },
      { label: 'Đổi mật khẩu' },
    ]);
  });

  it('renders sidebar collapse button inside Sidebar and invokes onToggleCollapse', () => {
    const onToggleCollapse = vi.fn();
    const authValue = {
      user: { role: { code: 'admin' }, permissions: [] },
      loading: false,
      permissionNotice: null,
      dismissNotice: vi.fn(),
      refreshAuth: vi.fn(),
      updateLocalUser: vi.fn(),
      logout: vi.fn(),
    };

    render(
      <MemoryRouter initialEntries={['/admin/customers']}>
        <AuthContext.Provider value={authValue}>
          <Sidebar collapsed={false} onToggleCollapse={onToggleCollapse} />
        </AuthContext.Provider>
      </MemoryRouter>
    );

    const collapseBtn = screen.getByRole('button', { name: 'Thu gọn thanh điều hướng' });
    fireEvent.click(collapseBtn);
    expect(onToggleCollapse).toHaveBeenCalledTimes(1);
  });

  it('renders header breadcrumb (Trang chủ / Quản lý Khách hàng) without sidebar collapse button', () => {
    const authValue = {
      user: { role: { code: 'admin' }, full_name: 'Admin TourGo', permissions: [] },
      loading: false,
      permissionNotice: null,
      dismissNotice: vi.fn(),
      refreshAuth: vi.fn(),
      updateLocalUser: vi.fn(),
      logout: vi.fn(),
    };

    render(
      <MemoryRouter initialEntries={['/admin/customers']}>
        <AuthContext.Provider value={authValue}>
          <Header onOpenMobileMenu={vi.fn()} />
        </AuthContext.Provider>
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: 'Trang chủ' })).toHaveAttribute('href', '/admin/dashboard');
    expect(screen.getByText('Quản lý Khách hàng')).toHaveAttribute('aria-current', 'page');
    expect(
      screen.queryByRole('button', { name: /Thu gọn thanh điều hướng|Mở rộng thanh điều hướng/ })
    ).not.toBeInTheDocument();
  });
});
