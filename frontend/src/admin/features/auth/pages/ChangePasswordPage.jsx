import { useState } from 'react';
import { KeyRound, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { AdminPageHeader, GlobalAlert } from '../../../shared/components';
import adminAuthApi from '../api/auth.api';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError } from '../../../shared/lib/error-handler';

/**
 * Trang Đổi mật khẩu chủ động dành cho Quản trị viên & Nhân sự (`/admin/change-password`).
 */
export default function ChangePasswordPage() {
  const { showSuccess } = useAdminFeedback();

  const [form, setForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    if (form.new_password !== form.confirm_password) {
      setFeedback({ type: 'error', message: 'Mật khẩu xác nhận không khớp.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminAuthApi.changePassword(form);
      const msg = res?.message || 'Đổi mật khẩu thành công!';
      setFeedback({ type: 'success', message: msg });
      showSuccess(msg);
      setForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      const detailMsg =
        Array.isArray(err?.errors) && err.errors.length > 0
          ? err.errors.map((eItem) => eItem.message).join('. ')
          : parseAdminError(err, 'Không thể đổi mật khẩu. Vui lòng thử lại.').message;
      setFeedback({ type: 'error', message: detailMsg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Đổi mật khẩu tài khoản"
        subtitle="Cập nhật mật khẩu đăng nhập hệ thống quản trị định kỳ để đảm bảo an toàn tài khoản"
      />

      <div className="card" style={{ maxWidth: '520px' }}>
        <div className="admin-row-gap-md" style={{ marginBottom: '18px' }}>
          <div className="admin-auth-icon" style={{ width: '42px', height: '42px' }}>
            <KeyRound size={20} />
          </div>
          <div className="admin-cell-sub">
            Mật khẩu mới cần tối thiểu 8 ký tự, bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt.
          </div>
        </div>

        {feedback.message && (
          <GlobalAlert
            variant={feedback.type === 'success' ? 'success' : 'error'}
            message={feedback.message}
            onDismiss={() => setFeedback({ type: '', message: '' })}
          />
        )}

        <form onSubmit={handleSubmit} className="admin-stack-md">
          <div>
            <label className="form-label">Mật khẩu hiện tại</label>
            <div className="admin-input-wrap">
              <input
                type={showCurrent ? 'text' : 'password'}
                required
                className="form-control has-right-icon"
                value={form.current_password}
                onChange={(e) => setForm({ ...form, current_password: e.target.value })}
                placeholder="Nhập mật khẩu hiện tại"
              />
              <button
                type="button"
                className="admin-input-icon-btn"
                onClick={() => setShowCurrent((v) => !v)}
                aria-label={showCurrent ? 'Ẩn mật khẩu hiện tại' : 'Hiện mật khẩu hiện tại'}
                tabIndex={-1}
              >
                {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label className="form-label">Mật khẩu mới</label>
            <div className="admin-input-wrap">
              <input
                type={showNew ? 'text' : 'password'}
                required
                className="form-control has-right-icon"
                value={form.new_password}
                onChange={(e) => setForm({ ...form, new_password: e.target.value })}
                placeholder="Nhập mật khẩu mới"
              />
              <button
                type="button"
                className="admin-input-icon-btn"
                onClick={() => setShowNew((v) => !v)}
                aria-label={showNew ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'}
                tabIndex={-1}
              >
                {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label className="form-label">Xác nhận mật khẩu mới</label>
            <input
              type={showNew ? 'text' : 'password'}
              required
              className="form-control"
              value={form.confirm_password}
              onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
              placeholder="Nhập lại mật khẩu mới"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn btn-primary">
            <CheckCircle2 size={16} />
            <span>{submitting ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
