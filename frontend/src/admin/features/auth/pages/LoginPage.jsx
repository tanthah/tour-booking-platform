import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ShieldCheck, Mail, Lock, Eye, EyeOff, LogIn } from 'lucide-react';
import adminAuthApi from '../api/auth.api';
import { usePermission } from '../../../shared/hooks/usePermission';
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
  const { user, canAccessAdmin, updateLocalUser, refreshAuth } = usePermission();

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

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
          : err?.message || 'Đăng nhập thất bại. Vui lòng kiểm tra email và mật khẩu.';
      setError(detail);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #1d4ed8 100%)',
        padding: '24px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '430px',
          background: '#ffffff',
          borderRadius: '18px',
          padding: '36px 32px',
          boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.45)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '26px' }}>
          <div
            style={{
              width: '54px',
              height: '54px',
              borderRadius: '14px',
              background: '#eff6ff',
              color: '#2563eb',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '12px',
            }}
          >
            <ShieldCheck size={28} />
          </div>
          <h1 style={{ fontSize: '22px', fontWeight: 700, color: '#0f172a', margin: 0 }}>
            TourGo Admin Portal
          </h1>
          <p style={{ fontSize: '13.5px', color: '#64748b', margin: '6px 0 0' }}>
            Đăng nhập dành cho Quản trị viên & Nhân sự nội bộ
          </p>
        </div>

        {error && (
          <div
            style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#b91c1c',
              padding: '10px 14px',
              borderRadius: '10px',
              fontSize: '13px',
              marginBottom: '18px',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '16px' }}>
          <div>
            <label
              htmlFor="admin-login-email"
              style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}
            >
              Email công vụ
            </label>
            <div style={{ position: 'relative' }}>
              <Mail
                size={16}
                color="#94a3b8"
                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                id="admin-login-email"
                type="email"
                required
                autoFocus
                value={form.email}
                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                placeholder="admin@tourgo.vn"
                style={{
                  width: '100%',
                  padding: '11px 12px 11px 38px',
                  borderRadius: '10px',
                  border: '1px solid #cbd5e1',
                  fontSize: '14px',
                  outline: 'none',
                }}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-login-password"
              style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}
            >
              Mật khẩu
            </label>
            <div style={{ position: 'relative' }}>
              <Lock
                size={16}
                color="#94a3b8"
                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                id="admin-login-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                placeholder="••••••••"
                style={{
                  width: '100%',
                  padding: '11px 40px 11px 38px',
                  borderRadius: '10px',
                  border: '1px solid #cbd5e1',
                  fontSize: '14px',
                  outline: 'none',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'none',
                  color: '#64748b',
                  cursor: 'pointer',
                  padding: '4px',
                }}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            style={{
              marginTop: '6px',
              width: '100%',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '12px 16px',
              borderRadius: '10px',
              border: 'none',
              background: '#2563eb',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: '14.5px',
              cursor: submitting ? 'not-allowed' : 'pointer',
              opacity: submitting ? 0.75 : 1,
            }}
          >
            <LogIn size={17} />
            {submitting ? 'Đang xác thực...' : 'Đăng nhập hệ thống'}
          </button>
        </form>

        <div
          style={{
            marginTop: '20px',
            paddingTop: '16px',
            borderTop: '1px solid #f1f5f9',
            textAlign: 'center',
            fontSize: '12.5px',
            color: '#64748b',
          }}
        >
          Chưa có tài khoản nhân viên? Vui lòng liên hệ Quản trị viên hoặc Trưởng phòng để được cấp tài khoản.
        </div>
      </div>
    </div>
  );
}
