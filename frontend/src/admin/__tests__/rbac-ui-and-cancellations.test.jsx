/**
 * Frontend Vitest — Kiểm thử RBAC UI (<Can perform="...">) cho Dashboard & Hủy tour/Hoàn tiền
 * Phủ các Test Case: TC-17, TC-44.2, TC-48.1 (tầng giao diện Admin)
 */
import { useEffect } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Can from '../shared/components/Can';
import { AuthContext, AuthProvider } from '../app/providers';
import PermissionRoute from '../app/PermissionRoute';
import { PERMISSIONS as P } from '../shared/constants/permission-keys';
import { ADMIN_STORAGE_KEYS } from '../shared/constants/storageKeys';

const mockAxiosGet = vi.hoisted(() => vi.fn());

vi.mock('../shared/lib/api-client', () => ({
  default: {
    get: mockAxiosGet,
  },
}));

vi.mock('../features/notifications/context/AdminNotificationContext', () => ({
  AdminNotificationProvider: ({ children }) => children,
}));

function renderWithAuth(user, ui) {
  const authValue = {
    user,
    loading: false,
    permissionNotice: null,
    dismissNotice: vi.fn(),
    refreshAuth: vi.fn(),
    updateLocalUser: vi.fn(),
    logout: vi.fn(),
  };

  return render(<AuthContext.Provider value={authValue}>{ui}</AuthContext.Provider>);
}

describe('TC-17: Ẩn/hiện số liệu doanh thu Dashboard theo quyền dashboard.revenue', () => {
  function DashboardSummaryStub() {
    return (
      <div>
        <Can perform={P.DASHBOARD_VIEW}>
          <section data-testid="operational-overview">Tổng quan đơn hàng & lượt đặt</section>
        </Can>
        <Can perform={P.DASHBOARD_REVENUE} fallback={<span data-testid="revenue-hidden">Không có quyền xem doanh thu</span>}>
          <section data-testid="revenue-metrics">Doanh thu tháng: 125.000.000 đ</section>
        </Can>
      </div>
    );
  }

  it('Staff chỉ có dashboard.view (thiếu dashboard.revenue) chỉ thấy tổng quan vận hành và bị ẩn doanh thu', () => {
    renderWithAuth(
      { role: { code: 'staff' }, position: 'MEMBER', permissions: [P.DASHBOARD_VIEW] },
      <DashboardSummaryStub />
    );
    expect(screen.getByTestId('operational-overview')).toBeInTheDocument();
    expect(screen.queryByTestId('revenue-metrics')).not.toBeInTheDocument();
    expect(screen.getByTestId('revenue-hidden')).toBeInTheDocument();
  });

  it('Staff Kế toán có cả dashboard.view & dashboard.revenue thấy đầy đủ số liệu doanh thu', () => {
    renderWithAuth(
      { role: { code: 'staff' }, position: 'MEMBER', permissions: [P.DASHBOARD_VIEW, P.DASHBOARD_REVENUE] },
      <DashboardSummaryStub />
    );
    expect(screen.getByTestId('operational-overview')).toBeInTheDocument();
    expect(screen.getByTestId('revenue-metrics')).toBeInTheDocument();
  });

  it('Admin luôn thấy cả tổng quan lẫn doanh thu mà không cần liệt kê mảng permissions', () => {
    renderWithAuth({ role: { code: 'admin' }, permissions: [] }, <DashboardSummaryStub />);
    expect(screen.getByTestId('operational-overview')).toBeInTheDocument();
    expect(screen.getByTestId('revenue-metrics')).toBeInTheDocument();
  });
});

describe('TC-44.2: Phân tách nút thao tác Hủy tour Bước 1 vs Duyệt/Hoàn tiền Bước 2-3', () => {
  function CancellationActionsStub() {
    return (
      <div>
        <Can perform={P.BOOKING_CANCEL_REVIEW}>
          <button type="button">Tiếp nhận & Kiểm tra (Bước 1)</button>
        </Can>
        <Can perform={P.REFUND_APPROVE}>
          <button type="button">Phê duyệt hủy</button>
          <button type="button">Từ chối hủy</button>
        </Can>
        <Can perform={P.REFUND_PROCESS}>
          <button type="button">Xác nhận chi hoàn tiền</button>
        </Can>
      </div>
    );
  }

  it('Staff chỉ có booking.cancel_review chỉ thấy nút Bước 1, bị ẩn nút Phê duyệt/Từ chối & Chi hoàn tiền', () => {
    renderWithAuth(
      {
        role: { code: 'staff' },
        position: 'MEMBER',
        permissions: [P.BOOKING_VIEW, P.BOOKING_CANCEL_REVIEW, P.REFUND_VIEW],
      },
      <CancellationActionsStub />
    );
    expect(screen.getByRole('button', { name: 'Tiếp nhận & Kiểm tra (Bước 1)' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Phê duyệt hủy' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Từ chối hủy' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Xác nhận chi hoàn tiền' })).not.toBeInTheDocument();
  });

  it('Trưởng phòng được bật opt-in refund.approve (chưa bật refund.process) thấy nút Duyệt/Từ chối nhưng ẩn nút Chi hoàn tiền', () => {
    renderWithAuth(
      {
        role: { code: 'staff' },
        position: 'HEAD',
        permissions: [P.BOOKING_CANCEL_REVIEW, P.REFUND_VIEW, P.REFUND_APPROVE],
      },
      <CancellationActionsStub />
    );
    expect(screen.getByRole('button', { name: 'Phê duyệt hủy' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Từ chối hủy' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Xác nhận chi hoàn tiền' })).not.toBeInTheDocument();
  });

  it('Admin thấy đầy đủ cả 4 nút thao tác Hủy tour & Hoàn tiền', () => {
    renderWithAuth({ role: { code: 'admin' }, permissions: [] }, <CancellationActionsStub />);
    expect(screen.getByRole('button', { name: 'Tiếp nhận & Kiểm tra (Bước 1)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Phê duyệt hủy' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Từ chối hủy' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Xác nhận chi hoàn tiền' })).toBeInTheDocument();
  });
});

describe('TC-48.1 (UI): Kiểm soát hiển thị hành động đa module qua <Can>', () => {
  function MultiModuleToolbarStub() {
    return (
      <div>
        <Can perform={P.TOUR_CREATE}><button type="button">Tạo Tour</button></Can>
        <Can perform={P.BOOKING_MANAGE}><button type="button">Xác nhận cọc</button></Can>
        <Can perform={P.ARTICLE_PUBLISH}><button type="button">Xuất bản bài viết</button></Can>
        <Can perform={P.JOURNEY_ADMIN}><button type="button">Hủy hành trình</button></Can>
        <Can perform={P.EMAIL_VIEW}><button type="button">Xem chiến dịch Email</button></Can>
      </div>
    );
  }

  it('Staff 0 quyền bị ẩn toàn bộ 5 nút thao tác (Default-Deny UI)', () => {
    renderWithAuth({ role: { code: 'staff' }, position: 'MEMBER', permissions: [] }, <MultiModuleToolbarStub />);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('Staff chỉ có tour.create chỉ thấy đúng nút Tạo Tour, ẩn toàn bộ 4 module còn lại', () => {
    renderWithAuth(
      { role: { code: 'staff' }, position: 'MEMBER', permissions: [P.TOUR_VIEW, P.TOUR_CREATE] },
      <MultiModuleToolbarStub />
    );
    expect(screen.getByRole('button', { name: 'Tạo Tour' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Xác nhận cọc' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Xuất bản bài viết' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Hủy hành trình' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Xem chiến dịch Email' })).not.toBeInTheDocument();
  });
});

describe('AuthProvider + PermissionRoute — Không lặp unmount/remount khi nhận tourgo:refresh-auth', () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockAxiosGet.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('giữ nguyên trang đã mount (không tạo vòng lặp tải lại) khi nhận 403 / tourgo:refresh-auth và gộp các sự kiện liên tiếp', async () => {
    const nv2User = {
      _id: 'nv2-1',
      full_name: 'Nhân viên 2 Sản phẩm Tour',
      email: 'nhanvien2sanpham@tourgo.com',
      role: { code: 'staff' },
      position: 'MEMBER',
      department: { code: 'product', name: 'Sản phẩm Tour', is_active: true },
      permissions: [P.TOUR_VIEW],
      can_access_admin: true,
    };

    window.localStorage.setItem(ADMIN_STORAGE_KEYS.TOKEN, 'nv2-jwt-token');
    window.localStorage.setItem(ADMIN_STORAGE_KEYS.USER, JSON.stringify(nv2User));
    mockAxiosGet.mockResolvedValue({ data: nv2User });

    let mountCount = 0;
    function TourListStub() {
      useEffect(() => {
        mountCount += 1;
      }, []);
      return <div data-testid="tour-page-content">Danh sách Tour</div>;
    }

    render(
      <MemoryRouter initialEntries={['/admin/tours']}>
        <AuthProvider>
          <PermissionRoute required={[P.TOUR_VIEW, P.TOUR_CREATE, P.TOUR_UPDATE]}>
            <TourListStub />
          </PermissionRoute>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('tour-page-content')).toBeInTheDocument();
      expect(mountCount).toBe(1);
    });
    expect(mockAxiosGet).toHaveBeenCalledTimes(1);

    // Giả lập nhiều lỗi 403 liên tiếp phát sự kiện tourgo:refresh-auth
    await act(async () => {
      window.dispatchEvent(new Event('tourgo:refresh-auth'));
      window.dispatchEvent(new Event('tourgo:refresh-auth'));
      window.dispatchEvent(new Event('tourgo:refresh-auth'));
    });

    await waitFor(() => {
      expect(mockAxiosGet).toHaveBeenCalledTimes(2);
    });

    // Trang vẫn giữ nguyên instance cũ, không bị unmount/remount lại
    expect(screen.getByTestId('tour-page-content')).toBeInTheDocument();
    expect(mountCount).toBe(1);
  });

  it('tự động chuyển sang màn hình Không đủ quyền nếu /auth/me trả về bộ quyền đã bị thu hồi', async () => {
    const nv2Initial = {
      _id: 'nv2-2',
      full_name: 'Nhân viên 2',
      email: 'nhanvien2sanpham@tourgo.com',
      role: { code: 'staff' },
      position: 'MEMBER',
      department: { code: 'product', name: 'Sản phẩm Tour', is_active: true },
      permissions: [P.TOUR_VIEW],
      can_access_admin: true,
    };
    const nv2Revoked = {
      ...nv2Initial,
      permissions: [P.CUSTOMER_VIEW],
    };

    window.localStorage.setItem(ADMIN_STORAGE_KEYS.TOKEN, 'nv2-jwt-token');
    window.localStorage.setItem(ADMIN_STORAGE_KEYS.USER, JSON.stringify(nv2Initial));
    mockAxiosGet
      .mockResolvedValueOnce({ data: nv2Initial })
      .mockResolvedValueOnce({ data: nv2Revoked });

    render(
      <MemoryRouter initialEntries={['/admin/tours']}>
        <AuthProvider>
          <PermissionRoute required={P.TOUR_VIEW}>
            <div data-testid="tour-page-content">Danh sách Tour</div>
          </PermissionRoute>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('tour-page-content')).toBeInTheDocument();
    });

    await act(async () => {
      window.dispatchEvent(new Event('tourgo:refresh-auth'));
    });

    await waitFor(() => {
      expect(screen.queryByTestId('tour-page-content')).not.toBeInTheDocument();
    });
    expect(screen.getByText(/Không đủ quyền truy cập|403/i)).toBeInTheDocument();
  });
});
