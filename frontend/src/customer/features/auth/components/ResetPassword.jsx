import { useState, useRef, useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import userService from '../api/auth.api';

/**
 * ResetPassword Component - Form Đặt lại mật khẩu mới
 * Quy trình: Nhập mã OTP 6 chữ số + Mật khẩu mới + Xác nhận mật khẩu mới
 */
const OTP_EXPIRY_SECONDS = 120;

const ResetPassword = ({ email, onResetSuccess, onSwitchToLogin }) => {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [formData, setFormData] = useState({
    new_password: '',
    confirm_password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [countdown, setCountdown] = useState(OTP_EXPIRY_SECONDS);
  const [canResend, setCanResend] = useState(false);
  const inputRefs = useRef([]);

  // Countdown timer
  useEffect(() => {
    if (countdown <= 0) {
      setCanResend(true);
      return;
    }
    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  // Auto focus ô OTP đầu tiên
  useEffect(() => {
    if (inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, []);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // Xử lý OTP input
  const handleOtpChange = (index, value) => {
    if (value && !/^\d$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    if (error) setError('');
    if (success && !completed) setSuccess('');
    if (value && index < 5) {
      inputRefs.current[index + 1].focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      const newOtp = [...otp];
      newOtp[index - 1] = '';
      setOtp(newOtp);
      inputRefs.current[index - 1].focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').trim();
    if (/^\d{6}$/.test(pastedData)) {
      setOtp(pastedData.split(''));
      if (error) setError('');
      if (success && !completed) setSuccess('');
      inputRefs.current[5].focus();
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
    if (error) setError('');
  };

  const validate = () => {
    const errors = {};
    const otpCode = otp.join('');

    if (otpCode.length !== 6) {
      errors.otp = 'Vui lòng nhập đủ 6 chữ số OTP';
    }

    if (!formData.new_password) {
      errors.new_password = 'Mật khẩu mới là bắt buộc';
    } else if (formData.new_password.length < 8) {
      errors.new_password = 'Mật khẩu mới phải có ít nhất 8 ký tự';
    } else if (
      !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_+\-=[\]{};':"|,.<>/?]).{8,}$/.test(
        formData.new_password
      )
    ) {
      errors.new_password = 'Mật khẩu mới phải chứa chữ thường, chữ hoa, số và ký tự đặc biệt';
    }

    if (!formData.confirm_password) {
      errors.confirm_password = 'Vui lòng nhập lại mật khẩu mới';
    } else if (formData.new_password !== formData.confirm_password) {
      errors.confirm_password = 'Mật khẩu nhập lại không khớp';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await userService.resetPassword({
        email,
        otp: otp.join(''),
        new_password: formData.new_password,
        confirm_password: formData.confirm_password,
      });

      setCompleted(true);
      setSuccess('Đổi mật khẩu thành công! Đang chuyển sang đăng nhập...');

      setTimeout(() => {
        onResetSuccess();
      }, 1500);
    } catch (err) {
      setError(err.message || 'Đổi mật khẩu thất bại. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  // Gửi lại OTP
  const handleResend = async () => {
    if (resending || loading || completed) return;

    setResending(true);
    setError('');

    try {
      await userService.resendOtp({ email, type: 'FORGOT_PASSWORD' });
      setCountdown(OTP_EXPIRY_SECONDS);
      setCanResend(false);
      setOtp(['', '', '', '', '', '']);
      setSuccess('Mã OTP mới đã được gửi tới email của bạn');
      setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 0);
    } catch (err) {
      setError(err.message || 'Gửi lại OTP thất bại.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="auth-form-active">
      <div className="auth-modal-header">
        <h2>Đổi mật khẩu</h2>
        <p>
          Nhập mã OTP đã gửi tới <strong className="auth-email-highlight">{email}</strong>
        </p>
      </div>

      {error && (
        <div className="auth-alert error" role="alert">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="auth-alert success" role="status">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* OTP 6 ô */}
        <div className="otp-inputs" style={{ marginBottom: '8px' }}>
          {otp.map((digit, index) => (
            <input
              key={index}
              ref={(el) => (inputRefs.current[index] = el)}
              type="text"
              inputMode="numeric"
              maxLength={1}
              className={`otp-input ${digit ? 'filled' : ''} ${fieldErrors.otp ? 'error' : ''}`}
              value={digit}
              onChange={(e) => handleOtpChange(index, e.target.value)}
              onKeyDown={(e) => handleOtpKeyDown(index, e)}
              onPaste={index === 0 ? handleOtpPaste : undefined}
              disabled={loading || resending || completed}
              autoComplete="one-time-code"
            />
          ))}
        </div>
        {fieldErrors.otp && (
          <div className="auth-form-error justify-content-center mb-3" role="alert">
            <AlertTriangle size={13} aria-hidden="true" />
            <span>{fieldErrors.otp}</span>
          </div>
        )}

        {/* Countdown & Resend */}
        <div className="otp-timer text-center">
          {!canResend ? (
            <>
              Hết hạn sau <span className="countdown">{formatTime(countdown)}</span>
            </>
          ) : (
            <button
              type="button"
              className="otp-resend-btn"
              onClick={handleResend}
              disabled={loading || resending || completed}
            >
              {resending ? 'Đang gửi lại...' : 'Gửi lại mã OTP'}
            </button>
          )}
        </div>

        {/* Mật khẩu mới */}
        <div className="auth-form-group">
          <label htmlFor="reset-new-password">Mật khẩu mới</label>
          <div className="password-wrapper">
            <input
              id="reset-new-password"
              type={showPassword ? 'text' : 'password'}
              name="new_password"
              autoComplete="new-password"
              className={`auth-form-input ${fieldErrors.new_password ? 'is-invalid' : ''}`}
              placeholder="Tối thiểu 8 ký tự"
              value={formData.new_password}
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
          {fieldErrors.new_password && (
            <div className="auth-form-error" role="alert">
              <AlertTriangle size={13} aria-hidden="true" />
              <span>{fieldErrors.new_password}</span>
            </div>
          )}
        </div>

        {/* Xác nhận mật khẩu */}
        <div className="auth-form-group">
          <label htmlFor="reset-confirm-password">Xác nhận mật khẩu</label>
          <div className="password-wrapper">
            <input
              id="reset-confirm-password"
              type={showConfirmPassword ? 'text' : 'password'}
              name="confirm_password"
              autoComplete="new-password"
              className={`auth-form-input ${fieldErrors.confirm_password ? 'is-invalid' : ''}`}
              placeholder="Tối thiểu 8 ký tự"
              value={formData.confirm_password}
              onChange={handleChange}
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              aria-label={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            >
              {showConfirmPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
            </button>
          </div>
          {fieldErrors.confirm_password && (
            <div className="auth-form-error" role="alert">
              <AlertTriangle size={13} aria-hidden="true" />
              <span>{fieldErrors.confirm_password}</span>
            </div>
          )}
        </div>

        <button type="submit" className="auth-submit-btn" disabled={loading || resending || completed}>
          {loading && <span className="spinner" aria-hidden="true" />}
          <span>{loading ? 'Đang xử lý...' : 'Đặt lại mật khẩu'}</span>
        </button>
      </form>

      <div className="auth-footer">
        Bạn đã nhớ mật khẩu?{' '}
        <button type="button" className="auth-link" onClick={onSwitchToLogin}>
          Đăng nhập
        </button>
      </div>
    </div>
  );
};

export default ResetPassword;
