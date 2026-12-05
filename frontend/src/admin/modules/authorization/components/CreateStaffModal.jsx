import { useState } from 'react';
import { X, Copy, Check, UserPlus } from 'lucide-react';
import authorizationService from '../authorizationService';

function generateTempPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let body = '';
  for (let i = 0; i < 6; i++) {
    body += chars[Math.floor(Math.random() * chars.length)];
  }
  return `Tg@${body}9`;
}

/**
 * Modal tạo trực tiếp tài khoản email đăng nhập nhân viên (dùng chung Admin & Trưởng phòng)
 * FR-ST-01, FR-HD-09, BR-14
 */
export default function CreateStaffModal({
  mode = 'admin', // 'admin' | 'head'
  departments = [],
  lockedDepartment = null,
  onClose,
  onSuccess,
}) {
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    temp_password: generateTempPassword(),
    department_id: lockedDepartment?._id || departments[0]?._id || '',
    position: 'MEMBER',
    reason: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdCredentials, setCreatedCredentials] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.reason.trim().length < 10) {
      setError('Lý do tạo tài khoản phải tối thiểu 10 ký tự.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'head') {
        await authorizationService.createTeamMember({
          full_name: form.full_name,
          email: form.email,
          phone: form.phone,
          temp_password: form.temp_password,
          reason: form.reason,
        });
      } else {
        await authorizationService.createStaffByAdmin(form);
      }
      setCreatedCredentials({
        email: form.email.trim().toLowerCase(),
        temp_password: form.temp_password,
        full_name: form.full_name.trim(),
      });
      if (onSuccess) onSuccess();
    } catch (err) {
      const msg =
        Array.isArray(err?.errors) && err.errors.length > 0
          ? err.errors.map((i) => i.message).join('. ')
          : err?.message || 'Không thể tạo tài khoản nhân viên';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = () => {
    if (!createdCredentials) return;
    const text = `Tài khoản đăng nhập TourGo:\nEmail: ${createdCredentials.email}\nMật khẩu tạm: ${createdCredentials.temp_password}\n(Vui lòng đổi mật khẩu ngay ở lần đăng nhập đầu tiên)`;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
      <div style={{ width: '100%', maxWidth: '520px', background: '#fff', borderRadius: '14px', overflow: 'hidden', boxShadow: '0 20px 50px rgba(0,0,0,0.2)' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '16px' }}>
            <UserPlus size={20} color="#2563eb" />
            <span>Tạo tài khoản email đăng nhập nhân viên</span>
          </div>
          <button type="button" onClick={onClose} style={{ color: '#64748b' }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ padding: '20px' }}>
          {createdCredentials ? (
            <div>
              <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '10px', padding: '16px', marginBottom: '16px' }}>
                <div style={{ fontWeight: 700, color: '#065f46', marginBottom: '8px' }}>
                  Tạo tài khoản thành công cho {createdCredentials.full_name}!
                </div>
                <p style={{ fontSize: '13px', color: '#047857', marginBottom: '10px' }}>
                  Mật khẩu tạm chỉ hiển thị <strong>duy nhất một lần</strong>. Hãy sao chép và bàn giao cho nhân viên; nhân viên sẽ bắt buộc đổi mật khẩu ở lần đăng nhập đầu tiên.
                </p>
                <div style={{ background: '#fff', borderRadius: '8px', padding: '12px', border: '1px solid #d1fae5', fontFamily: 'monospace', fontSize: '13px' }}>
                  <div>Email: <strong>{createdCredentials.email}</strong></div>
                  <div>Mật khẩu tạm: <strong>{createdCredentials.temp_password}</strong></div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="btn btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '9px 16px', borderRadius: '8px', background: '#2563eb', color: '#fff', fontWeight: 600 }}
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? 'Đã sao chép' : 'Sao chép thông tin đăng nhập'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  style={{ padding: '9px 16px', borderRadius: '8px', background: '#f1f5f9', color: '#334155', fontWeight: 600 }}
                >
                  Đóng
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '12px' }}>
              <div style={{ background: '#eff6ff', color: '#1e40af', fontSize: '12px', padding: '10px 12px', borderRadius: '8px' }}>
                Lưu ý: Chức năng này khởi tạo tài khoản đăng nhập vào hệ thống TourGo (không tạo hộp thư mail server). Nhân viên mới (MEMBER) bắt đầu với quyền rỗng.
              </div>

              {error && (
                <div style={{ background: '#fee2e2', color: '#b91c1c', padding: '10px 12px', borderRadius: '8px', fontSize: '13px' }}>
                  {error}
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Họ và tên *</label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="Nguyễn Văn An"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Email đăng nhập *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="an.nguyen@tourgo.vn"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Số điện thoại *</label>
                  <input
                    type="text"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="0912345678"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Mật khẩu tạm (bắt buộc đổi lần đầu) *</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    required
                    value={form.temp_password}
                    onChange={(e) => setForm({ ...form, temp_password: e.target.value })}
                    style={{ flex: 1, padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', fontFamily: 'monospace' }}
                  />
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, temp_password: generateTempPassword() })}
                    style={{ padding: '0 12px', borderRadius: '8px', background: '#f1f5f9', fontSize: '12px', fontWeight: 600 }}
                  >
                    Tạo lại
                  </button>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Phòng ban *</label>
                  {mode === 'head' ? (
                    <input
                      type="text"
                      disabled
                      value={lockedDepartment ? `${lockedDepartment.name} (${lockedDepartment.code})` : ''}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '14px' }}
                    />
                  ) : (
                    <select
                      required
                      value={form.department_id}
                      onChange={(e) => setForm({ ...form, department_id: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                    >
                      <option value="">-- Chọn phòng ban --</option>
                      {departments.filter((d) => d.is_active).map((d) => (
                        <option key={d._id} value={d._id}>{d.name} ({d.code})</option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Chức vụ</label>
                  {mode === 'head' ? (
                    <input
                      type="text"
                      disabled
                      value="Nhân viên (MEMBER)"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '14px' }}
                    />
                  ) : (
                    <select
                      value={form.position}
                      onChange={(e) => setForm({ ...form, position: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                    >
                      <option value="MEMBER">Nhân viên (MEMBER)</option>
                      <option value="HEAD">Trưởng phòng (HEAD)</option>
                    </select>
                  )}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Lý do tạo tài khoản (tối thiểu 10 ký tự) *</label>
                <textarea
                  rows={2}
                  required
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  placeholder="Ví dụ: Tuyển mới nhân viên điều hành tour quý 4/2026"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button type="button" onClick={onClose} style={{ padding: '9px 16px', borderRadius: '8px', background: '#f1f5f9', fontWeight: 600 }}>
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{ padding: '9px 18px', borderRadius: '8px', background: '#2563eb', color: '#fff', fontWeight: 600 }}
                >
                  {submitting ? 'Đang tạo...' : 'Tạo tài khoản'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
