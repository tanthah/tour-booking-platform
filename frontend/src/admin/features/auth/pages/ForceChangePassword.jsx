import { useState } from 'react';
import { KeyRound, LogOut, CheckCircle2 } from 'lucide-react';
import adminAuthApi from '../api/auth.api';
import { usePermission } from '../../../shared/hooks/usePermission';
import { GlobalAlert } from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError } from '../../../shared/lib/error-handler';

export default function ForceChangePassword() {
  const { user, updateLocalUser, logout } = usePermission();
  const { showSuccess } = useAdminFeedback();

  const [form, setForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.new_password !== form.confirm_password) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminAuthApi.changeFirstPassword(form);
      if (res?.data?.user) {
        updateLocalUser(res.data.user);
      }
      showSuccess('Đổi mật khẩu lần đầu thành công!');
    } catch (err) {
      const detailMsg =
        Array.isArray(err?.errors) && err.errors.length > 0
          ? err.errors.map((eItem) => eItem.message).join('. ')
          : parseAdminError(err, 'Không thể đổi mật khẩu. Vui lòng thử lại.').message;
      setError(detailMsg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-auth-shell admin-auth-shell--subtle">
      <div className="admin-auth-card" style={{ maxWidth: '460px' }}>
        <div className="admin-row-gap-md" style={{ alignItems: 'flex-start', marginBottom: '18px' }}>
          <div className="admin-auth-icon">
            <KeyRound size={24} />
          </div>
          <div>
            <h2 className="admin-panel-title" style={{ fontSize: '1.25rem' }}>
              Đổi mật khẩu lần đầu
            </h2>
            <p className="admin-cell-sub" style={{ margin: '4px 0 0' }}>
              Xin chào <strong>{user?.full_name}</strong> ({user?.email}). Vì lý do bảo mật, bạn cần
              đổi mật khẩu tạm trước khi sử dụng hệ thống.
            </p>
          </div>
        </div>

        {error && <GlobalAlert variant="error" message={error} onDismiss={() => setError('')} />}

        <form onSubmit={handleSubmit} className="admin-stack-sm">
          <div>
            <label className="form-label">Mật khẩu tạm hiện tại</label>
            <input
              type="password"
              required
              className="form-control"
              value={form.current_password}
              onChange={(e) => setForm({ ...form, current_password: e.target.value })}
              placeholder="Nhập mật khẩu tạm được cấp"
            />
          </div>

          <div>
            <label className="form-label">Mật khẩu mới</label>
            <input
              type="password"
              required
              className="form-control"
              value={form.new_password}
              onChange={(e) => setForm({ ...form, new_password: e.target.value })}
              placeholder="Ít nhất 8 ký tự gồm chữ hoa, thường, số & ký tự đặc biệt"
            />
          </div>

          <div>
            <label className="form-label">Xác nhận mật khẩu mới</label>
            <input
              type="password"
              required
              className="form-control"
              value={form.confirm_password}
              onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
              placeholder="Nhập lại mật khẩu mới"
            />
          </div>

          <div className="admin-row-gap-sm" style={{ marginTop: '8px' }}>
            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary"
              style={{ flex: 1 }}
            >
              <CheckCircle2 size={16} />
              <span>{submitting ? 'Đang cập nhật...' : 'Xác nhận đổi mật khẩu'}</span>
            </button>
            <button type="button" onClick={logout} className="btn btn-secondary">
              <LogOut size={16} />
              <span>Thoát</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
