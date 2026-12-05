import { useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { usePermission } from '../shared/hooks/usePermission';
import { getAdminToken } from '../shared/constants/storageKeys';
import ForceChangePassword from '../features/auth/pages/ForceChangePassword';

/**
 * ProtectedRoute cho toàn bộ khu vực /admin/* (FR-UI-01, TC-18, TC-26)
 * Đọc riêng `tourgo_admin_token` để cô lập hoàn toàn với phiên Khách hàng (CRIT-02).
 */
export default function ProtectedRoute({ children }) {
  const { user, loading, canAccessAdmin } = usePermission();
  const token = getAdminToken();

  useEffect(() => {
    if (!loading && token && user && !canAccessAdmin) {
      window.alert('Tài khoản của bạn không có quyền truy cập khu vực quản trị.');
    }
  }, [loading, token, user, canAccessAdmin]);

  if (!token) {
    return <Navigate to="/admin/login" replace />;
  }

  if (loading && !user) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', color: '#64748b' }}>
        Đang kiểm tra phiên đăng nhập và phân quyền...
      </div>
    );
  }

  if (!user || !canAccessAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  if (user.must_change_password) {
    return <ForceChangePassword />;
  }

  return children || <Outlet />;
}
