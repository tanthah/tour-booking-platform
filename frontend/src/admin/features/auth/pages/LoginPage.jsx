import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, Mail, Lock, Eye, EyeOff, LogIn } from 'lucide-react';
import adminAuthApi from '../api/auth.api';
import { usePermission } from '../../../shared/hooks/usePermission';
import { GlobalAlert } from '../../../shared/components';
import { parseAdminError } from '../../../shared/lib/error-handler';
import {
  getAdminToken,
  setAdminSession,
  clearAdminSession,
} from '../../../shared/constants/storageKeys';

function isAdminPortalAccount(account) {
  if (!account) return false;
  const roleCode = account.role?.code?.toLowerCase() || '';
  return (
    account.can_access_admin === true ||
    roleCode === 'admin' ||
    (roleCode === 'staff' && Boolean(account.department || account.department_id))
  );
}

/**
 * Trang đăng nhập riêng cho Website Quản trị (`/admin/login` — Phase 18, CRIT-02 & Q5).
 * Không cung cấp chức năng tự đăng ký nhân viên (tài khoản nhân sự do Admin/Trưởng phòng cấp).
 */
export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, canAccessAdmin, updateLocalUser, refreshAuth } = usePermission();

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(() => location.state?.authError || '');

  if (getAdminToken() && user && canAccessAdmin) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await adminAuthApi.login({
        email: form.email.trim(),
        password: form.password,
      });

      const { token, user: loggedInUser } = res?.data || {};
      if (!token || !loggedInUser) {
        setError('Phản hồi đăng nhập không hợp lệ.');
        return;
      }

      if (!isAdminPortalAccount(loggedInUser)) {
        clearAdminSession();
        setError('Tài khoản này không có quyền truy cập hệ thống quản trị TourGo.');
        return;
      }

      setAdminSession(token, loggedInUser);
      updateLocalUser(loggedInUser);
      await refreshAuth({ silent: true });
      navigate('/admin', { replace: true });
    } catch (err) {
      const detail =
        Array.isArray(err?.errors) && err.errors.length > 0
          ? err.errors.map((item) => item.message).join('. ')
          : parseAdminError(err, 'Đăng nhập thất bại. Vui lòng kiểm tra email và mật khẩu.')
              .message;
      setError(detail);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-auth-shell">
      <div className="admin-auth-card">
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div className="admin-auth-icon" style={{ marginBottom: '12px' }}>
            <ShieldCheck size={28} />
          </div>
          <h1 className="admin-panel-title" style={{ fontSize: '1.375rem' }}>
            TourGo Admin Portal
          </h1>
          <p className="admin-cell-sub" style={{ margin: '6px 0 0' }}>
            Đăng nhập dành cho Quản trị viên &amp; Nhân sự nội bộ
          </p>
        </div>

        {error && <GlobalAlert variant="error" message={error} onDismiss={() => setError('')} />}

        <form onSubmit={handleSubmit} className="admin-stack-md">
          <div>
            <label htmlFor="admin-login-email" className="form-label">
              Email công vụ
            </label>
            <div className="admin-input-wrap">
              <Mail size={16} className="admin-input-icon-left" />
              <input
                id="admin-login-email"
                type="email"
                required
                autoFocus
                className="form-control has-left-icon"
                value={form.email}
                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                placeholder="admin@tourgo.vn"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-login-password" className="form-label">
              Mật khẩu
            </label>
            <div className="admin-input-wrap">
              <Lock size={16} className="admin-input-icon-left" />
              <input
                id="admin-login-password"
                type={showPassword ? 'text' : 'password'}
                required
                className="form-control has-left-icon has-right-icon"
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                placeholder="••••••••"
              />
              <button
                type="button"
                className="admin-input-icon-btn"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary"
            style={{ width: '100%', padding: '11px 16px' }}
          >
            <LogIn size={17} />
            <span>{submitting ? 'Đang xác thực...' : 'Đăng nhập hệ thống'}</span>
          </button>
        </form>

        <div
          className="admin-cell-sub"
          style={{
            marginTop: '20px',
            paddingTop: '16px',
            borderTop: '1px solid var(--admin-border-subtle)',
            textAlign: 'center',
          }}
        >
          Chưa có tài khoản nhân viên? Vui lòng liên hệ Quản trị viên hoặc Trưởng phòng để được cấp
          tài khoản.
        </div>
      </div>
    </div>
  );
}
