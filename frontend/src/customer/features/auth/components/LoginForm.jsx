import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Eye, EyeOff } from 'lucide-react';
import authApi from '../api/auth.api';
import {
  setCustomerSession,
  setAdminPortalSession,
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
 * LoginForm Component - Form Đăng nhập dành riêng cho Website Khách hàng.
 * - Tài khoản Khách hàng: lưu phiên vào `tourgo_customer_*` và giữ nguyên tại trang Khách hàng.
 * - Tài khoản Quản trị/Nhân sự có quyền Admin Portal: lưu phiên riêng vào `tourgo_admin_*`
 *   (không ghi đè `tourgo_customer_*`) và chuyển thẳng sang khu vực Quản trị.
 */
const LoginForm = ({
  onSwitchToRegister,
  onSwitchToForgot,
  onSwitchToOtp,
  onLoginSuccess,
  onClose,
}) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    remember_me: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (error) setError('');
    if (needsVerification) setNeedsVerification(false);
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.email.trim()) errors.email = 'Email là bắt buộc';
    else if (!/^\S+@\S+\.\S+$/.test(formData.email)) errors.email = 'Email không hợp lệ';
    if (!formData.password) errors.password = 'Mật khẩu là bắt buộc';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setLoading(true);
    setError('');
    setNeedsVerification(false);

    try {
      const response = await authApi.login({
        email: formData.email,
        password: formData.password,
      });

      const { token, user: loggedInUser } = response.data || {};
      if (!token || !loggedInUser) {
        setError('Phản hồi đăng nhập không hợp lệ.');
        return;
      }

      if (isAdminPortalAccount(loggedInUser)) {
        setAdminPortalSession(token, loggedInUser);
        const isAdminRole = loggedInUser.role?.code?.toLowerCase() === 'admin';
        onClose?.();
        navigate(isAdminRole ? '/admin/dashboard' : '/admin', { replace: true });
        return;
      }

      setCustomerSession(token, loggedInUser);

      if (onLoginSuccess) {
        onLoginSuccess(response.data);
      }
      onClose?.();
    } catch (err) {
      const msg = err.message || 'Đăng nhập thất bại. Vui lòng thử lại.';
      setError(msg);
      if (msg.toLowerCase().includes('chưa được xác thực')) {
        setNeedsVerification(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-form-active">
      <div className="auth-modal-header">
        <h2>Chào mừng bạn trở lại</h2>
        <p>Vui lòng đăng nhập email và mật khẩu để tiếp tục</p>
      </div>

      {error && (
        <div className="auth-alert error" role="alert">
          <AlertTriangle size={16} aria-hidden="true" />
          <div className="d-flex flex-column gap-1">
            <span>{error}</span>
            {needsVerification && onSwitchToOtp && formData.email.trim() && (
              <button
                type="button"
                className="auth-link text-start p-0"
                onClick={() => onSwitchToOtp(formData.email.trim())}
              >
                Xác thực OTP ngay
              </button>
            )}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="auth-form-group">
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            name="email"
            autoComplete="email"
            className={`auth-form-input ${fieldErrors.email ? 'is-invalid' : ''}`}
            placeholder="Ví dụ: lovana@gmail.com"
            value={formData.email}
            onChange={handleChange}
            autoFocus
          />
          {fieldErrors.email && (
            <div className="auth-form-error" role="alert">
              <AlertTriangle size={13} aria-hidden="true" />
              <span>{fieldErrors.email}</span>
            </div>
          )}
        </div>

        <div className="auth-form-group">
          <label htmlFor="login-password">Mật khẩu</label>
          <div className="password-wrapper">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="current-password"
              className={`auth-form-input ${fieldErrors.password ? 'is-invalid' : ''}`}
              placeholder="••••••"
              value={formData.password}
              onChange={handleChange}
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            >
              {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
            </button>
          </div>
          {fieldErrors.password && (
            <div className="auth-form-error" role="alert">
              <AlertTriangle size={13} aria-hidden="true" />
              <span>{fieldErrors.password}</span>
            </div>
          )}
        </div>

        <div className="auth-checkbox-row">
          <label>
            <input
              type="checkbox"
              name="remember_me"
              checked={formData.remember_me}
              onChange={handleChange}
            />
            Nhớ mật khẩu
          </label>
          <button type="button" className="auth-link" onClick={onSwitchToForgot}>
            Quên mật khẩu?
          </button>
        </div>

        <button type="submit" className="auth-submit-btn" disabled={loading}>
          {loading && <span className="spinner" aria-hidden="true" />}
          <span>{loading ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
        </button>
      </form>

      <div className="auth-footer">
        Bạn chưa có tài khoản?{' '}
        <button type="button" className="auth-link" onClick={onSwitchToRegister}>
          Đăng ký
        </button>
      </div>
    </div>
  );
};

export default LoginForm;
