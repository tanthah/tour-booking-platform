import { useState } from 'react';
import { KeyRound, LogOut, CheckCircle2 } from 'lucide-react';
import adminAuthApi from '../api/auth.api';
import { usePermission } from '../../../shared/hooks/usePermission';

export default function ForceChangePassword() {
  const { user, updateLocalUser, logout } = usePermission();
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
      window.alert('Đổi mật khẩu lần đầu thành công!');
    } catch (err) {
      const detailMsg =
        Array.isArray(err?.errors) && err.errors.length > 0
          ? err.errors.map((eItem) => eItem.message).join('. ')
          : err?.message || 'Không thể đổi mật khẩu. Vui lòng thử lại.';
      setError(detailMsg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9', padding: '24px' }}>
      <div style={{ width: '100%', maxWidth: '460px', background: '#fff', borderRadius: '16px', padding: '32px', boxShadow: '0 10px 30px rgba(15, 23, 42, 0.1)', border: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          <div style={{ width: 48, height: 48, borderRadius: '12px', background: '#dbeafe', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <KeyRound size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: '20px', fontWeight: 700, margin: 0, color: '#0f172a' }}>Đổi mật khẩu lần đầu</h2>
            <p style={{ fontSize: '13px', color: '#64748b', margin: '4px 0 0' }}>
              Xin chào <strong>{user?.full_name}</strong> ({user?.email}). Vì lý do bảo mật, bạn cần đổi mật khẩu tạm trước khi sử dụng hệ thống.
            </p>
          </div>
        </div>

        {error && (
          <div style={{ background: '#fee2e2', color: '#b91c1c', padding: '10px 14px', borderRadius: '8px', fontSize: '13px', marginBottom: '16px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '14px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
              Mật khẩu tạm hiện tại
            </label>
            <input
              type="password"
              required
              value={form.current_password}
              onChange={(e) => setForm({ ...form, current_password: e.target.value })}
              placeholder="Nhập mật khẩu tạm được cấp"
              style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
              Mật khẩu mới
            </label>
            <input
              type="password"
              required
              value={form.new_password}
              onChange={(e) => setForm({ ...form, new_password: e.target.value })}
              placeholder="Ít nhất 8 ký tự gồm chữ hoa, thường, số & ký tự đặc biệt"
              style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
              Xác nhận mật khẩu mới
            </label>
            <input
              type="password"
              required
              value={form.confirm_password}
              onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
              placeholder="Nhập lại mật khẩu mới"
              style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
            <button
              type="submit"
              disabled={submitting}
              style={{
                flex: 1,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '11px 16px',
                borderRadius: '8px',
                background: '#2563eb',
                color: '#fff',
                fontWeight: 600,
                fontSize: '14px',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <CheckCircle2 size={16} />
              {submitting ? 'Đang cập nhật...' : 'Xác nhận đổi mật khẩu'}
            </button>
            <button
              type="button"
              onClick={logout}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '11px 14px',
                borderRadius: '8px',
                background: '#f1f5f9',
                color: '#475569',
                fontWeight: 600,
                fontSize: '14px',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <LogOut size={16} />
              Thoát
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
