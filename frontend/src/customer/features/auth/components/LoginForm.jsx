import { useState } from 'react';
import authApi from '../api/auth.api';
import { setCustomerSession } from '../../../shared/constants/storageKeys';

/**
 * LoginForm Component - Form Đăng nhập dành riêng cho Website Khách hàng.
 * Lưu phiên độc lập vào `tourgo_customer_*`, không ghi đè hoặc chuyển hướng lẫn phiên Admin (CRIT-02).
 */
const LoginForm = ({ onSwitchToRegister, onSwitchToForgot, onLoginSuccess, onClose }) => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    remember_me: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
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

    try {
      const response = await authApi.login({
        email: formData.email,
        password: formData.password,
      });

      const { token, user: loggedInUser } = response.data || {};
      setCustomerSession(token, loggedInUser);

      if (onLoginSuccess) {
        onLoginSuccess(response.data);
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Đăng nhập thất bại. Vui lòng thử lại.');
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
        <div className="auth-alert error">
          <span>⚠</span> {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="auth-form-group">
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            name="email"
            className={`auth-form-input ${fieldErrors.email ? 'is-invalid' : ''}`}
            placeholder="Ví dụ: lovana@gmail.com"
            value={formData.email}
            onChange={handleChange}
            autoFocus
          />
          {fieldErrors.email && (
            <div className="auth-form-error">⚠ {fieldErrors.email}</div>
          )}
        </div>

        <div className="auth-form-group">
          <label htmlFor="login-password">Mật khẩu</label>
          <div className="password-wrapper">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              className={`auth-form-input ${fieldErrors.password ? 'is-invalid' : ''}`}
              placeholder="••••••"
              value={formData.password}
              onChange={handleChange}
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              tabIndex={-1}
            >
              {showPassword ? '🙈' : '👁'}
            </button>
          </div>
          {fieldErrors.password && (
            <div className="auth-form-error">⚠ {fieldErrors.password}</div>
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
          <span className="auth-link" onClick={onSwitchToForgot}>
            Quên mật khẩu?
          </span>
        </div>

        <button type="submit" className="auth-submit-btn" disabled={loading}>
          {loading && <span className="spinner" />}
          {loading ? 'Đang đăng nhập...' : 'Đăng Nhập'}
        </button>
      </form>

      <div className="auth-footer">
        Bạn chưa có tài khoản?{' '}
        <span className="auth-link" onClick={onSwitchToRegister}>
          Đăng ký
        </span>
      </div>
    </div>
  );
};

export default LoginForm;
