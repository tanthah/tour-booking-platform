import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import PermissionRoute from './PermissionRoute';
import { usePermission } from '../shared/hooks/usePermission';
import { ROUTE_PERMISSIONS, getFirstAllowedAdminRoute } from '../shared/constants/routePermissions';
import { LoadingState } from '../shared/components';
import AdminLayout from '../layouts/AdminLayout';
import NoPermission from '../features/rbac/pages/NoPermission';
import Forbidden from '../features/rbac/pages/Forbidden';

const LoginPage = lazy(() => import('../features/auth/pages/LoginPage'));
const SetPasswordPage = lazy(() => import('../features/auth/pages/SetPasswordPage'));
const ChangePasswordPage = lazy(() => import('../features/auth/pages/ChangePasswordPage'));
const DashboardPage = lazy(() => import('../features/dashboard/pages/DashboardPage'));

const Categories = lazy(() => import('../features/tours/pages/CategoryManagement'));
const CategoryForm = lazy(() => import('../features/tours/pages/CategoryForm'));
const Tours = lazy(() => import('../features/tours/pages/TourManagement'));
const TourForm = lazy(() => import('../features/tours/pages/TourForm'));
const OrderManagementPage = lazy(() => import('../features/orders/pages/OrderManagementPage'));
const OrderDetailPage = lazy(() => import('../features/orders/pages/OrderDetailPage'));
const TransactionListPage = lazy(() => import('../features/payments/pages/TransactionListPage'));
const TransactionDetailPage = lazy(() => import('../features/payments/pages/TransactionDetailPage'));
const CancelRequestListPage = lazy(() => import('../features/cancellations/pages/CancelRequestListPage'));
const CancelRequestDetailPage = lazy(() => import('../features/cancellations/pages/CancelRequestDetailPage'));
const SettingsPage = lazy(() => import('../features/settings/pages/SettingsPage'));
const Coupons = lazy(() => import('../features/promotions/pages/CouponManagement'));
const CouponForm = lazy(() => import('../features/promotions/pages/CouponForm'));
const Articles = lazy(() => import('../features/news/pages/ArticleManagement'));
const ArticleForm = lazy(() => import('../features/news/pages/ArticleForm'));
const ArticleCategories = lazy(() => import('../features/news/pages/ArticleCategories'));
const ArticleReviewQueue = lazy(() => import('../features/news/pages/ArticleReviewQueue'));
const JourneyList = lazy(() => import('../features/journeys/pages/JourneyList'));
const JourneyManage = lazy(() => import('../features/journeys/pages/JourneyManage'));
const SouvenirDepartures = lazy(() => import('../features/albums/pages/SouvenirDepartures'));
const AlbumManage = lazy(() => import('../features/albums/pages/AlbumManage'));
const SouvenirReviewQueue = lazy(() => import('../features/albums/pages/SouvenirReviewQueue'));
const BannerManagement = lazy(() => import('../features/home/pages/BannerManagement'));
const DestinationManagement = lazy(() => import('../features/home/pages/DestinationManagement'));
const ReviewManagementPage = lazy(() => import('../features/reviews/pages/ReviewManagementPage'));

// Module RBAC (Phase 20), Staff (Phase 21), Customers (Phase 19) & Audit (Phase 11)
const Departments = lazy(() => import('../features/rbac/pages/Departments'));
const DepartmentDetail = lazy(() => import('../features/rbac/pages/DepartmentDetail'));
const StaffListPage = lazy(() => import('../features/staff/pages/StaffListPage'));
const CustomerListPage = lazy(() => import('../features/customers/pages/CustomerListPage'));
const CustomerDetailPage = lazy(() => import('../features/customers/pages/CustomerDetailPage'));
const MyTeamPage = lazy(() => import('../features/staff/pages/MyTeamPage'));
const AuditLogsPage = lazy(() => import('../features/audit/pages/AuditLogsPage'));
const GuideManagement = lazy(() => import('../features/journeys/pages/GuideManagement'));

const SupportManagement = lazy(() => import('../features/support/pages/SupportManagement'));
const EmailManagementPage = lazy(() => import('../features/emails/pages/EmailManagementPage'));

function AdminIndexRedirect() {
  const { hasPerm, isAdmin, loading } = usePermission();
  if (loading) return null;
  const target = getFirstAllowedAdminRoute(hasPerm, isAdmin);
  return <Navigate to={target} replace />;
}

const renderLazy = (element) => (
  <Suspense fallback={<LoadingState message="Đang tải trang..." />}>{element}</Suspense>
);

const renderAuthLazy = (element) => (
  <Suspense
    fallback={
      <div className="admin-auth-shell admin-auth-shell--subtle">
        <LoadingState message="Đang tải trang..." />
      </div>
    }
  >
    {element}
  </Suspense>
);

const guard = (required, element) => (
  <PermissionRoute required={required}>{renderLazy(element)}</PermissionRoute>
);

export default function AdminRouter() {
  return (
    <Routes>
      {/* Trang đăng nhập quản trị công khai riêng biệt (Phase 18) */}
      <Route path="login" element={renderAuthLazy(<LoginPage />)} />
      <Route path="set-password" element={renderAuthLazy(<SetPasswordPage />)} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<AdminLayout />}>
          <Route index element={<AdminIndexRedirect />} />

          {/* Đổi mật khẩu tài khoản quản trị/nhân sự */}
          <Route path="change-password" element={renderLazy(<ChangePasswordPage />)} />

          {/* Trang trạng thái phân quyền */}
          <Route path="no-permission" element={<NoPermission />} />
          <Route path="forbidden" element={<Forbidden />} />

          {/* Thống kê Tổng quan (Dashboard) */}
          <Route path="dashboard" element={guard(ROUTE_PERMISSIONS.dashboard, <DashboardPage />)} />

          {/* Quản lý Đơn hàng */}
          <Route path="orders" element={guard(ROUTE_PERMISSIONS.orders, <OrderManagementPage />)} />
          <Route path="orders/:id" element={guard(ROUTE_PERMISSIONS.orders, <OrderDetailPage />)} />

          {/* Quản lý Thanh toán ZaloPay (Phase 23 - HIGH-03, II.5 #1, #2) */}
          <Route path="payments" element={guard(ROUTE_PERMISSIONS.payments, <TransactionListPage />)} />
          <Route path="payments/:id" element={guard(ROUTE_PERMISSIONS.payments, <TransactionDetailPage />)} />

          {/* Quản lý Hủy tour 2 bước & Hoàn tiền (Phase 24 - HIGH-03, Q3, II.5 #3–7) */}
          <Route path="cancellations" element={guard(ROUTE_PERMISSIONS.cancellations, <CancelRequestListPage />)} />
          <Route path="cancellations/:id" element={guard(ROUTE_PERMISSIONS.cancellations, <CancelRequestDetailPage />)} />

          {/* Quản lý Đánh giá Tour */}
          <Route path="reviews" element={guard(ROUTE_PERMISSIONS.reviews, <ReviewManagementPage />)} />

          {/* Quản lý Hành trình & Hướng dẫn viên */}
          <Route path="journeys" element={guard(ROUTE_PERMISSIONS.journeysMonitor, <JourneyList />)} />
          <Route path="my-journeys" element={guard(ROUTE_PERMISSIONS.myJourneys, <JourneyList mode="staff" />)} />
          <Route path="journeys/:journeyId" element={guard(ROUTE_PERMISSIONS.journeyDetail, <JourneyManage />)} />
          <Route path="guides" element={guard(ROUTE_PERMISSIONS.guides, <GuideManagement />)} />

          {/* Thiệp điện tử & Album kỷ niệm */}
          <Route path="souvenirs" element={guard(ROUTE_PERMISSIONS.souvenirs, <SouvenirDepartures />)} />
          <Route path="souvenirs/albums/:albumId" element={guard(ROUTE_PERMISSIONS.souvenirs, <AlbumManage />)} />
          <Route path="souvenirs/review-queue" element={guard(ROUTE_PERMISSIONS.souvenirsReviewQueue, <SouvenirReviewQueue />)} />

          {/* Quản lý Tin tức */}
          <Route path="articles" element={guard(ROUTE_PERMISSIONS.articles, <Articles />)} />
          <Route path="articles/review-queue" element={guard(ROUTE_PERMISSIONS.articlesReviewQueue, <ArticleReviewQueue />)} />
          <Route path="articles/create" element={guard(ROUTE_PERMISSIONS.articlesCreate, <ArticleForm />)} />
          <Route path="articles/edit/:id" element={guard(ROUTE_PERMISSIONS.articlesEdit, <ArticleForm />)} />
          <Route path="article-categories" element={guard(ROUTE_PERMISSIONS.articleCategories, <ArticleCategories />)} />

          {/* Quản lý Mã giảm giá (Coupon) */}
          <Route path="coupons" element={guard(ROUTE_PERMISSIONS.coupons, <Coupons />)} />
          <Route path="coupons/create" element={guard(ROUTE_PERMISSIONS.couponsCreate, <CouponForm />)} />
          <Route path="coupons/edit/:id" element={guard(ROUTE_PERMISSIONS.couponsEdit, <CouponForm />)} />

          {/* Quản lý Tour */}
          <Route path="tours" element={guard(ROUTE_PERMISSIONS.tours, <Tours />)} />
          <Route path="tours/create" element={guard(ROUTE_PERMISSIONS.toursCreate, <TourForm />)} />
          <Route path="tours/edit/:id" element={guard(ROUTE_PERMISSIONS.toursEdit, <TourForm />)} />

          {/* Quản lý Danh mục */}
          <Route path="categories" element={guard(ROUTE_PERMISSIONS.categories, <Categories />)} />
          <Route path="categories/create" element={guard(ROUTE_PERMISSIONS.categories, <CategoryForm />)} />
          <Route path="categories/edit/:id" element={guard(ROUTE_PERMISSIONS.categories, <CategoryForm />)} />

          {/* Phân quyền Phòng ban, Nhân viên, Khách hàng, Nhóm của tôi & Nhật ký */}
          <Route path="departments" element={guard(ROUTE_PERMISSIONS.departments, <Departments />)} />
          <Route path="departments/:id" element={guard(ROUTE_PERMISSIONS.departments, <DepartmentDetail />)} />
          <Route path="staff" element={guard(ROUTE_PERMISSIONS.staff, <StaffListPage />)} />
          <Route path="users" element={<Navigate to="/admin/staff" replace />} />
          <Route path="customers" element={guard(ROUTE_PERMISSIONS.customers, <CustomerListPage />)} />
          <Route path="customers/:id" element={guard(ROUTE_PERMISSIONS.customers, <CustomerDetailPage />)} />
          <Route path="my-team" element={guard(ROUTE_PERMISSIONS.myTeam, <MyTeamPage />)} />
          <Route path="audit-logs" element={guard(ROUTE_PERMISSIONS.auditLogs, <AuditLogsPage />)} />

          {/* Cài đặt chung & Trang chủ */}
          <Route path="support" element={guard(ROUTE_PERMISSIONS.support, <SupportManagement />)} />
          <Route path="emails" element={guard(ROUTE_PERMISSIONS.emails, <EmailManagementPage />)} />
          <Route path="homepage/banners" element={guard(ROUTE_PERMISSIONS.settings, <BannerManagement />)} />
          <Route path="homepage/destinations" element={guard(ROUTE_PERMISSIONS.settings, <DestinationManagement />)} />
          <Route path="settings" element={guard(ROUTE_PERMISSIONS.settings, <SettingsPage />)} />
        </Route>
      </Route>
    </Routes>
  );
}
