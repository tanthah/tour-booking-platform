import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ShieldCheck, Lock, Eye, EyeOff, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import adminAuthApi from '../api/auth.api';
import { GlobalAlert } from '../../../shared/components';
import { parseAdminError } from '../../../shared/lib/error-handler';

const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_+\-=[\]{};':"|,.<>/?]).{8,}$/;

/**
 * Trang đặt mật khẩu lần đầu cho nhân viên mới qua link mời dùng 1 lần (hiệu lực 48 giờ).
 * Route công khai: `/admin/set-password?token=...`
 */
export default function SetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = (searchParams.get('token') || '').trim();

  const [verifying, setVerifying] = useState(true);
  const [inviteInfo, setInviteInfo] = useState(null);
  const [verifyError, setVerifyError] = useState('');

  const [form, setForm] = useState({ new_password: '', confirm_password: '' });
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    let active = true;
    const verify = async () => {
      if (!token) {
        setVerifyError('Liên kết đặt mật khẩu bị thiếu hoặc không hợp lệ.');
        setVerifying(false);
        return;
      }
      setVerifying(true);
      setVerifyError('');
      try {
        const res = await adminAuthApi.verifyStaffInvite(token);
        if (!active) return;
        setInviteInfo(res?.data || null);
      } catch (err) {
        if (!active) return;
        setVerifyError(
          parseAdminError(err, 'Liên kết đặt mật khẩu đã hết hạn hoặc đã được sử dụng.').message
        );
      } finally {
        if (active) setVerifying(false);
      }
    };
    verify();
    return () => {
      active = false;
    };
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!PASSWORD_REGEX.test(form.new_password)) {
      setSubmitError(
        'Mật khẩu phải có ít nhất 8 ký tự, gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt.'
      );
      return;
    }
    if (form.new_password !== form.confirm_password) {
      setSubmitError('Mật khẩu nhập lại không khớp.');
      return;
    }

    setSubmitting(true);
    try {
      await adminAuthApi.completeStaffInvite({
        token,
        new_password: form.new_password,
        confirm_password: form.confirm_password,
      });
      setCompleted(true);
    } catch (err) {
      const detail =
        Array.isArray(err?.errors) && err.errors.length > 0
          ? err.errors.map((item) => item.message).join('. ')
          : parseAdminError(err, 'Không thể thiết lập mật khẩu. Vui lòng thử lại.').message;
      setSubmitError(detail);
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
            Kích hoạt tài khoản nhân sự
          </h1>
          <p className="admin-cell-sub" style={{ margin: '6px 0 0' }}>
            TourGo Admin Portal
          </p>
        </div>

        {verifying ? (
          <div className="admin-stack-sm" style={{ textAlign: 'center', padding: '16px 0' }}>
            <p className="admin-cell-sub">Đang kiểm tra liên kết kích hoạt...</p>
          </div>
        ) : completed ? (
          <div className="admin-stack-md">
            <div className="admin-success-box">
              <div className="admin-row-gap-sm" style={{ fontWeight: 700, marginBottom: '6px' }}>
                <CheckCircle2 size={18} />
                <span>Thiết lập mật khẩu thành công!</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.875rem' }}>
                Tài khoản <strong>{inviteInfo?.email}</strong> đã sẵn sàng. Bạn có thể đăng nhập
                vào hệ thống quản trị TourGo ngay bây giờ.
              </p>
            </div>
            <Link
              to="/admin/login"
              className="btn btn-primary"
              style={{ width: '100%', padding: '11px 16px' }}
            >
              <span>Đến trang đăng nhập</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        ) : verifyError ? (
          <div className="admin-stack-md">
            <div className="admin-danger-box">
              <div className="admin-row-gap-sm" style={{ fontWeight: 700, marginBottom: '6px' }}>
                <AlertTriangle size={18} />
                <span>Liên kết không khả dụng</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.875rem' }}>{verifyError}</p>
            </div>
            <p className="admin-cell-sub" style={{ margin: 0, textAlign: 'center' }}>
              Vui lòng liên hệ Quản trị viên hoặc Trưởng phòng để được cấp lại liên kết mới.
            </p>
            <Link
              to="/admin/login"
              className="btn btn-secondary"
              style={{ width: '100%', padding: '11px 16px' }}
            >
              Quay về trang đăng nhập
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="admin-stack-md">
            <div className="admin-info-box">
              Xin chào <strong>{inviteInfo?.full_name}</strong> ({inviteInfo?.email}). Vui lòng đặt
              mật khẩu đăng nhập mới cho tài khoản của bạn.
            </div>

            {submitError && (
              <GlobalAlert
                variant="error"
                message={submitError}
                onDismiss={() => setSubmitError('')}
              />
            )}

            <div>
              <label htmlFor="staff-new-password" className="form-label">
                Mật khẩu mới <span className="admin-text-danger">*</span>
              </label>
              <div className="admin-input-wrap">
                <Lock size={16} className="admin-input-icon-left" />
                <input
                  id="staff-new-password"
                  type={showNew ? 'text' : 'password'}
                  required
                  autoFocus
                  className="form-control has-left-icon has-right-icon"
                  value={form.new_password}
                  onChange={(e) => setForm((prev) => ({ ...prev, new_password: e.target.value }))}
                  placeholder="Tối thiểu 8 ký tự..."
                />
                <button
                  type="button"
                  className="admin-input-icon-btn"
                  onClick={() => setShowNew((v) => !v)}
                  aria-label={showNew ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  tabIndex={-1}
                >
                  {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <div className="admin-cell-sub" style={{ marginTop: '4px' }}>
                Gồm ít nhất 8 ký tự, có chữ hoa, chữ thường, số và ký tự đặc biệt.
              </div>
            </div>

            <div>
              <label htmlFor="staff-confirm-password" className="form-label">
                Xác nhận mật khẩu <span className="admin-text-danger">*</span>
              </label>
              <div className="admin-input-wrap">
                <Lock size={16} className="admin-input-icon-left" />
                <input
                  id="staff-confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  required
                  className="form-control has-left-icon has-right-icon"
                  value={form.confirm_password}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, confirm_password: e.target.value }))
                  }
                  placeholder="Nhập lại mật khẩu mới"
                />
                <button
                  type="button"
                  className="admin-input-icon-btn"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={showConfirm ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  tabIndex={-1}
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary"
              style={{ width: '100%', padding: '11px 16px' }}
            >
              <span>{submitting ? 'Đang lưu mật khẩu...' : 'Hoàn tất thiết lập mật khẩu'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
