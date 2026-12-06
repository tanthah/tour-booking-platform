import { useState } from 'react';
import { UserCheck } from 'lucide-react';
import { assignGuideAdmin } from '../api/journeys.api';
import { AdminModal, GlobalAlert } from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError } from '../../../shared/lib/error-handler';

function AssignGuideForm({ journey, guides, onClose, onSuccess, onSavingChange }) {
  const { showSuccess } = useAdminFeedback();

  const [guideId, setGuideId] = useState(() => journey?.guide_id?._id || journey?.guide_id || '');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      onSavingChange(true);
      setError('');
      await assignGuideAdmin(journey._id, {
        guide_id: guideId || null,
        reason: reason.trim() || 'Phân công nhân viên hướng dẫn',
      });
      showSuccess('Đã cập nhật phân công Hướng dẫn viên');
      onSuccess();
      onClose();
    } catch (err) {
      setError(parseAdminError(err, 'Không thể phân công nhân viên.').message);
    } finally {
      setSaving(false);
      onSavingChange(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="admin-stack-sm">
      <div className="admin-subcard admin-subcard--muted" style={{ fontSize: '0.85rem' }}>
        <div>
          <strong>Tour:</strong> {journey.tour_id?.title}
        </div>
        <div className="admin-cell-sub">Mã: {journey.tour_id?.code}</div>
      </div>

      {error && <GlobalAlert variant="error" message={error} onDismiss={() => setError('')} />}

      <div>
        <label className="form-label">Chọn nhân viên phụ trách</label>
        <select
          className="form-control"
          value={guideId}
          onChange={(e) => setGuideId(e.target.value)}
        >
          <option value="">-- Chưa phân công --</option>
          {guides.map((g) => (
            <option key={g._id} value={g._id}>
              {g.full_name} ({g.email} - {g.phone})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="form-label">Lý do / Ghi chú phân công</label>
        <input
          type="text"
          className="form-control"
          placeholder="VD: Phân công HDV chuyên tuyến..."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>

      <div className="admin-row-gap-sm" style={{ justifyContent: 'flex-end', marginTop: '8px' }}>
        <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
          Hủy
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Đang lưu...' : 'Xác nhận phân công'}
        </button>
      </div>
    </form>
  );
}

function AssignGuideModal({ show, journey, guides = [], onClose, onSuccess }) {
  const [saving, setSaving] = useState(false);

  return (
    <AdminModal
      show={show && Boolean(journey)}
      onClose={onClose}
      loading={saving}
      title={
        <span className="admin-row-gap-sm">
          <UserCheck size={18} className="admin-text-primary" />
          <span>Phân công Nhân viên Hướng dẫn</span>
        </span>
      }
    >
      {show && journey && (
        <AssignGuideForm
          key={journey._id}
          journey={journey}
          guides={guides}
          onClose={onClose}
          onSuccess={onSuccess}
          onSavingChange={setSaving}
        />
      )}
    </AdminModal>
  );
}

export default AssignGuideModal;
