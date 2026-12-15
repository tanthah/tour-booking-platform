import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthContext } from '../app/providers';
import { AdminFeedbackProvider } from '../shared/context/AdminFeedbackContext';
import { ADMIN_STORAGE_KEYS } from '../shared/constants/storageKeys';

// --- Mock các API module để smoke test chạy offline, không cần backend ---
vi.mock('../shared/lib/api-client', () => ({
  default: {
    get: vi.fn((url) => {
      if (url === '/categories/active') {
        return Promise.resolve({ data: [] });
      }
      if (url === '/tours') {
        return Promise.resolve({
          data: {
            tours: [
              {
                _id: 'tour-1',
                title: 'Tour Đà Nẵng 3N2Đ',
                code: 'DN-3N2D',
                base_price: 3500000,
                status: 'ACTIVE',
                category_id: { name: 'Biển đảo' },
              },
            ],
            pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
          },
        });
      }
      return Promise.resolve({ data: {} });
    }),
    post: vi.fn(() => Promise.resolve({ data: {} })),
    put: vi.fn(() => Promise.resolve({ data: {} })),
    patch: vi.fn(() => Promise.resolve({ data: {} })),
    delete: vi.fn(() => Promise.resolve({ data: {} })),
  },
}));

vi.mock('../features/dashboard/api/dashboard.api', () => ({
  getDashboardSummary: vi.fn(() =>
    Promise.resolve({
      data: {
        revenue: { net_revenue: 15000000, gross_revenue: 16000000, refunded_amount: 1000000, paid_order_count: 5 },
        orders: { total: 12, by_status: { CONFIRMED: 5, COMPLETED: 4, PENDING_PAYMENT: 3 } },
        customers: { total: 42, new_in_range: 6 },
        tours: { total: 8, active: 7, upcoming_departures: 10 },
        top_tours: [],
      },
    })
  ),
  getDashboardRevenue: vi.fn(() =>
    Promise.resolve({
      data: {
        range: { granularity: 'day' },
        totals: { gross_revenue: 16000000, refunded_amount: 1000000, net_revenue: 15000000, paid_order_count: 5 },
        series: [{ key: '2026-05-01', label: '01/05', net_revenue: 5000000, gross_revenue: 5000000, order_count: 2 }],
      },
    })
  ),
}));

vi.mock('../features/orders/api/orders.api', () => ({
  default: {
    listOrders: vi.fn(() =>
      Promise.resolve({
        data: {
          orders: [
            {
              _id: 'ord-1',
              order_code: 'TG-2026-0001',
              order_status: 'CONFIRMED',
              payment_status: 'PAID',
              total_amount: 4500000,
              createdAt: '2026-05-01T08:00:00Z',
              contact_info: { full_name: 'Nguyễn Văn A', phone: '0901234567' },
            },
          ],
          pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
        },
      })
    ),
    updateOrderStatus: vi.fn(() => Promise.resolve({ data: {} })),
  },
}));

vi.mock('../features/payments/api/payments.api', () => ({
  default: {
    listPayments: vi.fn(() =>
      Promise.resolve({
        data: {
          items: [
            {
              _id: 'pay-1',
              app_trans_id: '260501_0001',
              order_code: 'TG-2026-0001',
              payment_type: 'FULL',
              amount: 4500000,
              status: 'SUCCESS',
              createdAt: '2026-05-01T08:05:00Z',
            },
          ],
          summary: {
            total_amount_success: 4500000,
            count_success: 1,
            count_pending: 0,
            count_failed_or_expired: 0,
            count_refunded: 0,
          },
          pagination: { page: 1, limit: 15, total: 1, totalPages: 1 },
        },
      })
    ),
  },
}));

vi.mock('../features/journeys/api/journeys.api', () => ({
  listAllJourneysAdmin: vi.fn(() =>
    Promise.resolve({
      data: {
        items: [
          {
            _id: 'jrn-1',
            status: 'UPCOMING',
            tour_id: { code: 'PQ-01', title: 'Hành trình Phú Quốc' },
            departure_id: { start_datetime: '2026-06-01T00:00:00Z', meeting_point: 'Sân bay Tân Sơn Nhất' },
            guide_id: { full_name: 'Trần HDV', phone: '0909000111' },
            stops: [],
          },
        ],
      },
    })
  ),
  getAssignedJourneysStaff: vi.fn(() => Promise.resolve({ data: { items: [] } })),
  getAvailableGuidesAdmin: vi.fn(() => Promise.resolve({ data: [] })),
  cancelJourneyAdmin: vi.fn(() => Promise.resolve({ data: {} })),
}));

vi.mock('../features/news/api/news.api', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    default: {
      ...actual.default,
      getActiveCategories: vi.fn(() => Promise.resolve({ data: [] })),
      getArticles: vi.fn(() =>
        Promise.resolve({
          data: {
            articles: [
              {
                _id: 'art-1',
                title: 'Cẩm nang du lịch hè 2026',
                status: 'PUBLISHED',
                createdAt: '2026-05-01T09:00:00Z',
                author_id: { full_name: 'Biên tập viên' },
                category_id: { name: 'Cẩm nang' },
              },
            ],
            pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
          },
        })
      ),
    },
  };
});

vi.mock('../features/staff/api/staff.api', () => ({
  default: {
    listStaff: vi.fn(() =>
      Promise.resolve({
        data: {
          items: [
            {
              _id: 'stf-1',
              full_name: 'Lê Nhân Viên',
              email: 'staff@tourgo.vn',
              status: 'ACTIVE',
              department: { name: 'Vận hành' },
              position: 'MEMBER',
            },
          ],
          pagination: { page: 1, limit: 15, total: 1, totalPages: 1 },
        },
      })
    ),
  },
}));

vi.mock('../features/rbac/api/rbac.api', () => ({
  default: {
    listDepartments: vi.fn(() =>
      Promise.resolve({
        data: {
          items: [
            {
              _id: 'dept-1',
              name: 'Phòng Sản phẩm',
              code: 'PRODUCT',
              is_active: true,
              member_count: 3,
            },
          ],
        },
      })
    ),
    getPermissionCatalog: vi.fn(() => Promise.resolve({ data: { groups: [] } })),
    createDepartment: vi.fn(() => Promise.resolve({ data: {} })),
  },
}));

import DashboardPage from '../features/dashboard/pages/DashboardPage';
import TourManagement from '../features/tours/pages/TourManagement';
import OrderManagementPage from '../features/orders/pages/OrderManagementPage';
import TransactionListPage from '../features/payments/pages/TransactionListPage';
import JourneyList from '../features/journeys/pages/JourneyList';
import ArticleManagement from '../features/news/pages/ArticleManagement';
import StaffListPage from '../features/staff/pages/StaffListPage';
import Departments from '../features/rbac/pages/Departments';
import ProtectedRoute from '../app/ProtectedRoute';
import LoginPage from '../features/auth/pages/LoginPage';

const ADMIN_USER = {
  _id: 'admin-1',
  full_name: 'Quản trị viên TourGo',
  email: 'admin@tourgo.vn',
  role: { code: 'admin' },
  permissions: [],
  can_access_admin: true,
};

function renderWithAdminProviders(ui, { user = ADMIN_USER, initialEntries = ['/admin'] } = {}) {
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
    <MemoryRouter initialEntries={initialEntries}>
      <AuthContext.Provider value={authValue}>
        <AdminFeedbackProvider>{ui}</AdminFeedbackProvider>
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('Admin Smoke Tests — 8 nhóm nghiệp vụ & Luồng Auth', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('Nhóm 1 (overview): DashboardPage render tiêu đề và biểu đồ doanh thu', async () => {
    renderWithAdminProviders(<DashboardPage />);
    expect(screen.getByText(/Tổng quan/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(/Biểu đồ doanh thu/i)).toBeInTheDocument();
    });
  });

  it('Nhóm 2 (tour): TourManagement render danh sách tour', async () => {
    renderWithAdminProviders(<TourManagement />);
    await waitFor(() => {
      expect(screen.getByText('Tour Đà Nẵng 3N2Đ')).toBeInTheDocument();
    });
  });

  it('Nhóm 3 (sales): OrderManagementPage render bảng đơn hàng', async () => {
    renderWithAdminProviders(<OrderManagementPage />);
    await waitFor(() => {
      expect(screen.getByText('TG-2026-0001')).toBeInTheDocument();
    });
  });

  it('Nhóm 4 (finance): TransactionListPage render bảng giao dịch ZaloPay', async () => {
    renderWithAdminProviders(<TransactionListPage />);
    await waitFor(() => {
      expect(screen.getByText('260501_0001')).toBeInTheDocument();
    });
  });

  it('Nhóm 5 (operations): JourneyList render danh sách hành trình trực tiếp', async () => {
    renderWithAdminProviders(<JourneyList />);
    await waitFor(() => {
      expect(screen.getByText(/Hành trình Phú Quốc/)).toBeInTheDocument();
    });
  });

  it('Nhóm 6 (content): ArticleManagement render danh sách bài viết tin tức', async () => {
    renderWithAdminProviders(<ArticleManagement />);
    await waitFor(() => {
      expect(screen.getByText('Cẩm nang du lịch hè 2026')).toBeInTheDocument();
    });
  });

  it('Nhóm 7 (people): StaffListPage render danh sách nhân sự', async () => {
    renderWithAdminProviders(<StaffListPage />);
    await waitFor(() => {
      expect(screen.getByText('Lê Nhân Viên')).toBeInTheDocument();
    });
  });

  it('Nhóm 8 (system): Departments render danh sách phòng ban', async () => {
    renderWithAdminProviders(<Departments />);
    await waitFor(() => {
      expect(screen.getByText('Phòng Sản phẩm')).toBeInTheDocument();
    });
  });

  it('Auth Guard: ProtectedRoute chuyển hướng tài khoản không có quyền tới LoginPage với GlobalAlert (không gọi window.alert)', async () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    window.localStorage.setItem(ADMIN_STORAGE_KEYS.TOKEN, 'fake-customer-token');

    const nonAdminUser = {
      _id: 'cust-1',
      full_name: 'Khách hàng',
      role: { code: 'customer' },
      permissions: [],
      can_access_admin: false,
    };

    renderWithAdminProviders(
      <Routes>
        <Route path="/admin/login" element={<LoginPage />} />
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute>
              <div>Trang nội bộ Admin</div>
            </ProtectedRoute>
          }
        />
      </Routes>,
      { user: nonAdminUser, initialEntries: ['/admin/dashboard'] }
    );

    await waitFor(() => {
      expect(
        screen.getByText('Tài khoản của bạn không có quyền truy cập khu vực quản trị.')
      ).toBeInTheDocument();
    });
    expect(screen.getByText('TourGo Admin Portal')).toBeInTheDocument();
    expect(alertSpy).not.toHaveBeenCalled();
  });
});
