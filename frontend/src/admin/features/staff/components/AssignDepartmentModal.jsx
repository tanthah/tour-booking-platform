import { useState } from 'react';
import { Building2 } from 'lucide-react';
import staffApi from '../api/staff.api';
import { AdminModal, GlobalAlert } from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError } from '../../../shared/lib/error-handler';

export default function AssignDepartmentModal({
  show = true,
  user,
  departments = [],
  onClose,
  onSaved,
}) {
  const { showSuccess } = useAdminFeedback();

  const isCurrentlyCustomer = user?.role_id?.code === 'customer';
  const [action, setAction] = useState('ASSIGN');
  const [departmentId, setDepartmentId] = useState(
    user?.department_id?._id || departments[0]?._id || '',
  );
  const [position, setPosition] = useState(user?.position || 'MEMBER');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!user) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (reason.trim().length < 10) {
      setError('Lý do bắt buộc tối thiểu 10 ký tự.');
      return;
    }

    setSaving(true);
    try {
      await staffApi.assignDepartment(user._id, {
        action,
        department_id: action === 'REVOKE_STAFF' ? null : departmentId,
        position: action === 'REVOKE_STAFF' ? null : position,
        reason: reason.trim(),
        version: user.version,
      });
      showSuccess('Cập nhật phân công phòng ban thành công!');
      if (onSaved) onSaved();
      onClose();
    } catch (err) {
      setError(parseAdminError(err, 'Không thể cập nhật phân công phòng ban').message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminModal
      show={show}
      onClose={onClose}
      loading={saving}
      title={
        <span className="admin-row-gap-sm">
          <Building2 size={18} className="admin-text-primary" />
          <span>
            {isCurrentlyCustomer
              ? 'Nâng cấp Khách hàng thành Nhân viên'
              : 'Chuyển phòng / Đổi chức vụ'}
          </span>
        </span>
      }
    >
      <form onSubmit={handleSubmit} className="admin-stack-sm">
        <div className="admin-subcard admin-subcard--muted" style={{ fontSize: '0.85rem' }}>
          <div>
            <strong>{user.full_name}</strong> ({user.email})
          </div>
          <div className="admin-cell-sub" style={{ marginTop: '2px' }}>
            Hiện tại:{' '}
            {user.department_id
              ? `Phòng ${user.department_id.name} (${user.position})`
              : user.role_id?.name || 'Khách hàng'}
          </div>
        </div>

        {error && <GlobalAlert variant="error" message={error} onDismiss={() => setError('')} />}

        {!isCurrentlyCustomer && (
          <div>
            <label className="form-label">Hành động</label>
            <select
              className="form-control"
              value={action}
              onChange={(e) => setAction(e.target.value)}
            >
              <option value="ASSIGN">Gán / Chuyển phòng ban</option>
              <option value="REVOKE_STAFF">Thu hồi tư cách nhân viên (đưa về Khách hàng)</option>
            </select>
          </div>
        )}

        {action === 'ASSIGN' && (
          <>
            <div>
              <label className="form-label">
                Phòng ban đích <span className="admin-text-danger">*</span>
              </label>
              <select
                required
                className="form-control"
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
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
            </div>

            <div>
              <label className="form-label">Chức vụ</label>
              <select
                className="form-control"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
              >
                <option value="MEMBER">Nhân viên (MEMBER — quyền rỗng)</option>
                <option value="HEAD">Trưởng phòng (HEAD)</option>
              </select>
            </div>

            <div className="admin-warning-box">
              Lưu ý (BR-06): Khi chuyển sang phòng ban mới hoặc hạ chức Trưởng phòng, mọi quyền
              ngoại lệ cũ sẽ bị xóa sạch.
            </div>
          </>
        )}

        <div>
          <label className="form-label">
            Lý do (tối thiểu 10 ký tự) <span className="admin-text-danger">*</span>
          </label>
          <textarea
            rows={2}
            required
            className="form-control"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (error) setError('');
            }}
            placeholder="Ví dụ: Điều chuyển nhân sự sang phòng Điều hành Tour"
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
            disabled={saving}
          >
            Hủy
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Đang lưu...' : 'Xác nhận'}
          </button>
        </div>
      </form>
    </AdminModal>
  );
}
