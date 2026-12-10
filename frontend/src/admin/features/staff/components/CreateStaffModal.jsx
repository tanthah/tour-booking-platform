import { useState } from 'react';
import { Copy, Check, UserPlus, Mail, KeyRound } from 'lucide-react';
import staffApi from '../api/staff.api';
import { AdminModal, GlobalAlert } from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError } from '../../../shared/lib/error-handler';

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
  show = true,
  mode = 'admin', // 'admin' | 'head'
  departments = [],
  lockedDepartment = null,
  onClose,
  onSuccess,
}) {
  const { showSuccess } = useAdminFeedback();

  const [onboardingMode, setOnboardingMode] = useState('invite'); // 'invite' | 'temp_password'
  const [form, setForm] = useState(() => ({
    full_name: '',
    email: '',
    phone: '',
    temp_password: generateTempPassword(),
    department_id: lockedDepartment?._id || departments[0]?._id || '',
    position: 'MEMBER',
    reason: '',
  }));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdResult, setCreatedResult] = useState(null);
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
      const useTempPassword = onboardingMode === 'temp_password';
      let res;
      if (mode === 'head') {
        const payload = {
          full_name: form.full_name,
          email: form.email,
          phone: form.phone,
          reason: form.reason,
        };
        if (useTempPassword) payload.temp_password = form.temp_password;
        res = await staffApi.createTeamMember(payload);
      } else {
        const payload = {
          full_name: form.full_name,
          email: form.email,
          phone: form.phone,
          department_id: form.department_id,
          position: form.position,
          reason: form.reason,
        };
        if (useTempPassword) payload.temp_password = form.temp_password;
        res = await staffApi.createStaffByAdmin(payload);
      }
      const data = res?.data || {};
      setCreatedResult({
        mode: useTempPassword ? 'temp_password' : 'invite',
        email: form.email.trim().toLowerCase(),
        temp_password: useTempPassword ? form.temp_password : '',
        full_name: form.full_name.trim(),
        invite_sent: data.invite_sent !== false,
        invite_expiry_hours: data.invite_expiry_hours || 48,
      });
      showSuccess(
        useTempPassword
          ? `Đã tạo tài khoản nhân viên ${form.full_name.trim()}`
          : `Đã tạo tài khoản và gửi link đặt mật khẩu đến ${form.email.trim().toLowerCase()}`
      );
      if (onSuccess) onSuccess();
    } catch (err) {
      const msg =
        Array.isArray(err?.errors) && err.errors.length > 0
          ? err.errors.map((i) => i.message).join('. ')
          : parseAdminError(err, 'Không thể tạo tài khoản nhân viên').message;
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = () => {
    if (!createdResult || createdResult.mode !== 'temp_password') return;
    const text = `Tài khoản đăng nhập TourGo:\nEmail: ${createdResult.email}\nMật khẩu tạm: ${createdResult.temp_password}\n(Vui lòng đổi mật khẩu ngay ở lần đăng nhập đầu tiên)`;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AdminModal
      show={show}
      onClose={onClose}
      loading={submitting}
      title={
        <span className="admin-row-gap-sm">
          <UserPlus size={20} className="admin-text-primary" />
          <span>Tạo tài khoản email đăng nhập nhân viên</span>
        </span>
      }
    >
      {createdResult ? (
        <div className="admin-stack-md">
          {createdResult.mode === 'invite' ? (
            <div className="admin-success-box">
              <div style={{ fontWeight: 700, marginBottom: '8px' }}>
                Tạo tài khoản thành công cho {createdResult.full_name}!
              </div>
              {createdResult.invite_sent ? (
                <p style={{ fontSize: '0.875rem', marginBottom: '10px' }}>
                  Hệ thống đã gửi <strong>liên kết thiết lập mật khẩu dùng 1 lần</strong> (hiệu lực{' '}
                  <strong>{createdResult.invite_expiry_hours} giờ</strong>) tới email bên dưới.
                </p>
              ) : (
                <p style={{ fontSize: '0.875rem', marginBottom: '10px' }}>
                  Tài khoản đã được tạo nhưng email kích hoạt chưa gửi được. Vui lòng kiểm tra cấu
                  hình email hoặc đặt lại mật khẩu thủ công cho nhân viên.
                </p>
              )}
              <div className="admin-subcard admin-mono" style={{ fontSize: '0.85rem' }}>
                <div>
                  Email đăng nhập: <strong>{createdResult.email}</strong>
                </div>
              </div>
            </div>
          ) : (
            <div className="admin-success-box">
              <div style={{ fontWeight: 700, marginBottom: '8px' }}>
                Tạo tài khoản thành công cho {createdResult.full_name}!
              </div>
              <p style={{ fontSize: '0.8125rem', marginBottom: '10px' }}>
                Mật khẩu tạm chỉ hiển thị <strong>duy nhất một lần</strong>. Hãy sao chép và bàn
                giao cho nhân viên; nhân viên sẽ bắt buộc đổi mật khẩu ở lần đăng nhập đầu tiên.
              </p>
              <div className="admin-subcard admin-mono" style={{ fontSize: '0.85rem' }}>
                <div>
                  Email: <strong>{createdResult.email}</strong>
                </div>
                <div>
                  Mật khẩu tạm: <strong>{createdResult.temp_password}</strong>
                </div>
              </div>
            </div>
          )}

          <div className="admin-row-gap-sm" style={{ justifyContent: 'flex-end' }}>
            {createdResult.mode === 'temp_password' && (
              <button type="button" onClick={handleCopy} className="btn btn-primary">
                {copied ? <Check size={16} /> : <Copy size={16} />}
                <span>{copied ? 'Đã sao chép' : 'Sao chép thông tin đăng nhập'}</span>
              </button>
            )}
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Đóng
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="admin-stack-sm">
          <div className="admin-info-box">
            Lưu ý: Chức năng này khởi tạo tài khoản đăng nhập vào hệ thống TourGo (không tạo hộp
            thư mail server). Nhân viên mới (MEMBER) bắt đầu với quyền rỗng.
          </div>

          {error && (
            <GlobalAlert variant="error" message={error} onDismiss={() => setError('')} />
          )}

          <div>
            <label className="form-label">
              Họ và tên <span className="admin-text-danger">*</span>
            </label>
            <input
              type="text"
              required
              className="form-control"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              placeholder="Nguyễn Văn An"
            />
          </div>

          <div className="admin-grid-2">
            <div>
              <label className="form-label">
                Email đăng nhập <span className="admin-text-danger">*</span>
              </label>
              <input
                type="email"
                required
                className="form-control"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="an.nguyen@tourgo.vn"
              />
            </div>
            <div>
              <label className="form-label">
                Số điện thoại <span className="admin-text-danger">*</span>
              </label>
              <input
                type="text"
                required
                className="form-control"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="0912345678"
              />
            </div>
          </div>

          <div>
            <label className="form-label">Cách kích hoạt mật khẩu</label>
            <div className="admin-row-gap-sm">
              <button
                type="button"
                className={`btn btn-sm ${
                  onboardingMode === 'invite' ? 'btn-primary' : 'btn-secondary'
                }`}
                onClick={() => setOnboardingMode('invite')}
              >
                <Mail size={14} />
                <span>Gửi link đặt mật khẩu qua email (48h)</span>
              </button>
              <button
                type="button"
                className={`btn btn-sm ${
                  onboardingMode === 'temp_password' ? 'btn-primary' : 'btn-secondary'
                }`}
                onClick={() => setOnboardingMode('temp_password')}
              >
                <KeyRound size={14} />
                <span>Cấp mật khẩu tạm thủ công</span>
              </button>
            </div>
            {onboardingMode === 'invite' ? (
              <div className="admin-cell-sub" style={{ marginTop: '6px' }}>
                Khuyên dùng: Nhân viên tự bấm link trong email để đặt mật khẩu (không gửi mật khẩu
                dạng văn bản qua email).
              </div>
            ) : (
              <div style={{ marginTop: '8px' }}>
                <label className="form-label">
                  Mật khẩu tạm (bắt buộc đổi lần đầu) <span className="admin-text-danger">*</span>
                </label>
                <div className="admin-row-gap-sm">
                  <input
                    type="text"
                    required
                    className="form-control admin-mono"
                    value={form.temp_password}
                    onChange={(e) => setForm({ ...form, temp_password: e.target.value })}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setForm({ ...form, temp_password: generateTempPassword() })}
                  >
                    Tạo lại
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="admin-grid-2">
            <div>
              <label className="form-label">
                Phòng ban <span className="admin-text-danger">*</span>
              </label>
              {mode === 'head' ? (
                <input
                  type="text"
                  disabled
                  className="form-control"
                  value={
                    lockedDepartment ? `${lockedDepartment.name} (${lockedDepartment.code})` : ''
                  }
                />
              ) : (
                <select
                  required
                  className="form-control"
                  value={form.department_id}
                  onChange={(e) => setForm({ ...form, department_id: e.target.value })}
                >
                  <option value="">-- Chọn phòng ban --</option>
                  {departments
                    .filter((d) => d.is_active)
                    .map((d) => (
                      <option key={d._id} value={d._id}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                </select>
              )}
            </div>

            <div>
              <label className="form-label">Chức vụ</label>
              {mode === 'head' ? (
                <input
                  type="text"
                  disabled
                  className="form-control"
                  value="Nhân viên (MEMBER)"
                />
              ) : (
                <select
                  className="form-control"
                  value={form.position}
                  onChange={(e) => setForm({ ...form, position: e.target.value })}
                >
                  <option value="MEMBER">Nhân viên (MEMBER)</option>
                  <option value="HEAD">Trưởng phòng (HEAD)</option>
                </select>
              )}
            </div>
          </div>

          <div>
            <label className="form-label">
              Lý do tạo tài khoản (tối thiểu 10 ký tự){' '}
              <span className="admin-text-danger">*</span>
            </label>
            <textarea
              rows={2}
              required
              className="form-control"
              value={form.reason}
              onChange={(e) => {
                setForm({ ...form, reason: e.target.value });
                if (error) setError('');
              }}
              placeholder="Ví dụ: Tuyển mới nhân viên điều hành tour quý 4/2026"
            />
          </div>

          <div
            className="admin-row-gap-sm"
            style={{ justifyContent: 'flex-end', marginTop: '8px' }}
          >
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Đang tạo...' : 'Tạo tài khoản'}
            </button>
          </div>
        </form>
      )}
    </AdminModal>
  );
}
