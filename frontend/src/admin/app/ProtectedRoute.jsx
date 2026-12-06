import { Navigate, Outlet } from 'react-router-dom';
import { usePermission } from '../shared/hooks/usePermission';
import { getAdminToken } from '../shared/constants/storageKeys';
import { LoadingState } from '../shared/components';
import ForceChangePassword from '../features/auth/pages/ForceChangePassword';

/**
 * ProtectedRoute cho toàn bộ khu vực /admin/* (FR-UI-01, TC-18, TC-26)
 * Đọc riêng `tourgo_admin_token` để cô lập hoàn toàn với phiên Khách hàng (CRIT-02).
 */
export default function ProtectedRoute({ children }) {
  const { user, loading, canAccessAdmin } = usePermission();
  const token = getAdminToken();

  if (!token) {
    return <Navigate to="/admin/login" replace />;
  }

  if (loading && !user) {
    return (
      <div className="admin-auth-shell admin-auth-shell--subtle">
        <LoadingState message="Đang kiểm tra phiên đăng nhập và phân quyền..." />
      </div>
    );
  }

  if (!user || !canAccessAdmin) {
    const authError =
      user && !canAccessAdmin
        ? 'Tài khoản của bạn không có quyền truy cập khu vực quản trị.'
        : undefined;
    return (
      <Navigate
        to="/admin/login"
        replace
        state={authError ? { authError } : undefined}
      />
    );
  }

  if (user.must_change_password) {
    return <ForceChangePassword />;
  }

  return children || <Outlet />;
}
