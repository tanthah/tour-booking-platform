import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import PermissionRoute from './PermissionRoute';
import { usePermission } from '../shared/hooks/usePermission';
import { ROUTE_PERMISSIONS, getFirstAllowedAdminRoute } from '../shared/constants/routePermissions';
import LoginPage from '../features/auth/pages/LoginPage';
import SetPasswordPage from '../features/auth/pages/SetPasswordPage';
import ChangePasswordPage from '../features/auth/pages/ChangePasswordPage';
import AdminLayout from '../layouts/AdminLayout';
import DashboardPage from '../features/dashboard/pages/DashboardPage';

import Categories from '../features/tours/pages/CategoryManagement';
import CategoryForm from '../features/tours/pages/CategoryForm';
import Tours from '../features/tours/pages/TourManagement';
import TourForm from '../features/tours/pages/TourForm';
import OrderManagementPage from '../features/orders/pages/OrderManagementPage';
import OrderDetailPage from '../features/orders/pages/OrderDetailPage';
import TransactionListPage from '../features/payments/pages/TransactionListPage';
import TransactionDetailPage from '../features/payments/pages/TransactionDetailPage';
import CancelRequestListPage from '../features/cancellations/pages/CancelRequestListPage';
import CancelRequestDetailPage from '../features/cancellations/pages/CancelRequestDetailPage';
import SettingsPage from '../features/settings/pages/SettingsPage';
import Coupons from '../features/promotions/pages/CouponManagement';
import CouponForm from '../features/promotions/pages/CouponForm';
import Articles from '../features/news/pages/ArticleManagement';
import ArticleForm from '../features/news/pages/ArticleForm';
import ArticleCategories from '../features/news/pages/ArticleCategories';
import ArticleReviewQueue from '../features/news/pages/ArticleReviewQueue';
import JourneyList from '../features/journeys/pages/JourneyList';
import JourneyManage from '../features/journeys/pages/JourneyManage';
import SouvenirDepartures from '../features/albums/pages/SouvenirDepartures';
import AlbumManage from '../features/albums/pages/AlbumManage';
import SouvenirReviewQueue from '../features/albums/pages/SouvenirReviewQueue';
import BannerManagement from '../features/home/pages/BannerManagement';
import DestinationManagement from '../features/home/pages/DestinationManagement';
import ReviewManagementPage from '../features/reviews/pages/ReviewManagementPage';

// Module RBAC (Phase 20), Staff (Phase 21), Customers (Phase 19) & Audit (Phase 11)
import Departments from '../features/rbac/pages/Departments';
import DepartmentDetail from '../features/rbac/pages/DepartmentDetail';
import StaffListPage from '../features/staff/pages/StaffListPage';
import CustomerListPage from '../features/customers/pages/CustomerListPage';
import CustomerDetailPage from '../features/customers/pages/CustomerDetailPage';
import MyTeamPage from '../features/staff/pages/MyTeamPage';
import AuditLogsPage from '../features/audit/pages/AuditLogsPage';
import NoPermission from '../features/rbac/pages/NoPermission';
import Forbidden from '../features/rbac/pages/Forbidden';
import GuideManagement from '../features/journeys/pages/GuideManagement';

import SupportManagement from '../features/support/pages/SupportManagement';
import EmailManagementPage from '../features/emails/pages/EmailManagementPage';

function AdminIndexRedirect() {
  const { hasPerm, isAdmin, loading } = usePermission();
  if (loading) return null;
  const target = getFirstAllowedAdminRoute(hasPerm, isAdmin);
  return <Navigate to={target} replace />;
}

const guard = (required, element) => <PermissionRoute required={required}>{element}</PermissionRoute>;

export default function AdminRouter() {
  return (
    <Routes>
      {/* Trang đăng nhập quản trị công khai riêng biệt (Phase 18) */}
      <Route path="login" element={<LoginPage />} />
      <Route path="set-password" element={<SetPasswordPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<AdminLayout />}>
          <Route index element={<AdminIndexRedirect />} />

          {/* Đổi mật khẩu tài khoản quản trị/nhân sự */}
          <Route path="change-password" element={<ChangePasswordPage />} />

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
