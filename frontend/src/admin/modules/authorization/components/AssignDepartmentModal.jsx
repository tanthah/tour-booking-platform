import { useState } from 'react';
import { X, Building2 } from 'lucide-react';
import authorizationService from '../authorizationService';

export default function AssignDepartmentModal({ user, departments = [], onClose, onSaved }) {
  const isCurrentlyCustomer = user?.role_id?.code === 'customer';
  const [action, setAction] = useState('ASSIGN');
  const [departmentId, setDepartmentId] = useState(user?.department_id?._id || departments[0]?._id || '');
  const [position, setPosition] = useState(user?.position || 'MEMBER');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (reason.trim().length < 10) {
      setError('Lý do bắt buộc tối thiểu 10 ký tự.');
      return;
    }

    setSaving(true);
    try {
      await authorizationService.assignDepartment(user._id, {
        action,
        department_id: action === 'REVOKE_STAFF' ? null : departmentId,
        position: action === 'REVOKE_STAFF' ? null : position,
        reason: reason.trim(),
        version: user.version,
      });
      window.alert('Cập nhật phân công phòng ban thành công!');
      if (onSaved) onSaved();
      onClose();
    } catch (err) {
      setError(err?.message || 'Không thể cập nhật phân công phòng ban');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
      <div style={{ width: '100%', maxWidth: '480px', background: '#fff', borderRadius: '14px', overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
            <Building2 size={18} color="#2563eb" />
            <span>{isCurrentlyCustomer ? 'Nâng cấp Khách hàng thành Nhân viên' : 'Chuyển phòng / Đổi chức vụ'}</span>
          </div>
          <button type="button" onClick={onClose}><X size={20} color="#64748b" /></button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '20px', display: 'grid', gap: '12px' }}>
          <div style={{ fontSize: '13px', background: '#f8fafc', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <div><strong>{user.full_name}</strong> ({user.email})</div>
            <div style={{ color: '#64748b', marginTop: '2px' }}>
              Hiện tại: {user.department_id ? `Phòng ${user.department_id.name} (${user.position})` : user.role_id?.name || 'Khách hàng'}
            </div>
          </div>

          {error && (
            <div style={{ background: '#fee2e2', color: '#b91c1c', padding: '10px 12px', borderRadius: '8px', fontSize: '13px' }}>
              {error}
            </div>
          )}

          {!isCurrentlyCustomer && (
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Hành động</label>
              <select
                value={action}
                onChange={(e) => setAction(e.target.value)}
                style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
              >
                <option value="ASSIGN">Gán / Chuyển phòng ban</option>
                <option value="REVOKE_STAFF">Thu hồi tư cách nhân viên (đưa về Khách hàng)</option>
              </select>
            </div>
          )}

          {action === 'ASSIGN' && (
            <>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Phòng ban đích *</label>
                <select
                  required
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                >
                  <option value="">-- Chọn phòng ban --</option>
                  {departments.filter((d) => d.is_active).map((d) => (
                    <option key={d._id} value={d._id}>{d.name} ({d.code})</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Chức vụ</label>
                <select
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                >
                  <option value="MEMBER">Nhân viên (MEMBER — quyền rỗng)</option>
                  <option value="HEAD">Trưởng phòng (HEAD)</option>
                </select>
              </div>
              <div style={{ fontSize: '12px', color: '#b45309', background: '#fffbeb', padding: '8px 10px', borderRadius: '6px' }}>
                Lưu ý (BR-06): Khi chuyển sang phòng ban mới hoặc hạ chức Trưởng phòng, mọi quyền ngoại lệ cũ sẽ bị xóa sạch.
              </div>
            </>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Lý do (tối thiểu 10 ký tự) *</label>
            <textarea
              rows={2}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ví dụ: Điều chuyển nhân sự sang phòng Điều hành Tour"
              style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '4px' }}>
            <button type="button" onClick={onClose} style={{ padding: '9px 14px', borderRadius: '8px', background: '#f1f5f9', fontWeight: 600 }}>
              Hủy
            </button>
            <button type="submit" disabled={saving} style={{ padding: '9px 18px', borderRadius: '8px', background: '#2563eb', color: '#fff', fontWeight: 600 }}>
              {saving ? 'Đang lưu...' : 'Xác nhận'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
