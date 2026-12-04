import { useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { usePermission } from './usePermission';
import ForceChangePassword from '../modules/authorization/pages/ForceChangePassword';

/**
 * ProtectedRoute cho toàn bộ khu vực /admin/* (FR-UI-01, TC-18, TC-26)
 * - Chưa đăng nhập -> chuyển về trang chủ
 * - Tài khoản Khách hàng (canAccessAdmin = false) -> chuyển về trang chủ kèm cảnh báo
 * - Tài khoản nhân viên mới chưa đổi mật khẩu tạm -> hiển thị trang Đổi mật khẩu lần đầu
 */
export default function ProtectedRoute({ children }) {
  const { user, loading, canAccessAdmin } = usePermission();
  const token = localStorage.getItem('token');

  useEffect(() => {
    if (!loading && token && user && !canAccessAdmin) {
      window.alert('Tài khoản của bạn không có quyền truy cập khu vực quản trị.');
    }
  }, [loading, token, user, canAccessAdmin]);

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (loading && !user) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', color: '#64748b' }}>
        Đang kiểm tra phiên đăng nhập và phân quyền...
      </div>
    );
  }

  if (!user || !canAccessAdmin) {
    return <Navigate to="/" replace />;
  }

  if (user.must_change_password) {
    return <ForceChangePassword />;
  }

  return children || <Outlet />;
}
