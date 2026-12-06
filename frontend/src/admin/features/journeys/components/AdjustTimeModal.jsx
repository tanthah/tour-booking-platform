import { useState } from 'react';
import { Clock } from 'lucide-react';
import { adjustStopTime } from '../api/journeys.api';
import { AdminModal, GlobalAlert } from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError } from '../../../shared/lib/error-handler';

const toLocalInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
};

function AdjustTimeForm({ journeyId, stop, onClose, onSuccess, onSavingChange }) {
  const { showSuccess } = useAdminFeedback();

  const [plannedStart, setPlannedStart] = useState(() => toLocalInput(stop?.planned_start));
  const [plannedEnd, setPlannedEnd] = useState(() => toLocalInput(stop?.planned_end));
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('Bắt buộc nhập lý do điều chỉnh thời gian.');
      return;
    }
    try {
      setSaving(true);
      onSavingChange(true);
      setError('');
      await adjustStopTime(journeyId, stop._id, {
        planned_start: plannedStart ? new Date(plannedStart).toISOString() : null,
        planned_end: plannedEnd ? new Date(plannedEnd).toISOString() : null,
        reason: reason.trim(),
        note: note.trim(),
        version: stop.version,
      });
      showSuccess('Đã cập nhật giờ dự kiến');
      onSuccess();
      onClose();
    } catch (err) {
      setError(parseAdminError(err, 'Không thể điều chỉnh thời gian.').message);
    } finally {
      setSaving(false);
      onSavingChange(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="admin-stack-sm">
      <div className="admin-subcard admin-subcard--muted" style={{ fontSize: '0.85rem' }}>
        <strong>Địa điểm:</strong> {stop.name}
      </div>

      {error && <GlobalAlert variant="error" message={error} onDismiss={() => setError('')} />}

      <div className="admin-grid-2">
        <div>
          <label className="form-label">Giờ bắt đầu dự kiến</label>
          <input
            type="datetime-local"
            className="form-control"
            value={plannedStart}
            onChange={(e) => setPlannedStart(e.target.value)}
          />
        </div>
        <div>
          <label className="form-label">Giờ kết thúc dự kiến</label>
          <input
            type="datetime-local"
            className="form-control"
            value={plannedEnd}
            onChange={(e) => setPlannedEnd(e.target.value)}
          />
        </div>
      </div>

      <div>
        <label className="form-label admin-text-danger">Lý do điều chỉnh (Bắt buộc) *</label>
        <input
          type="text"
          className="form-control"
          placeholder="VD: Kẹt xe trên tuyến đường di chuyển..."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          required
        />
      </div>

      <div>
        <label className="form-label">Ghi chú</label>
        <input
          type="text"
          className="form-control"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>

      <div className="admin-row-gap-sm" style={{ justifyContent: 'flex-end', marginTop: '8px' }}>
        <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
          Hủy
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
        </button>
      </div>
    </form>
  );
}

function AdjustTimeModal({ show, journeyId, stop, onClose, onSuccess }) {
  const [saving, setSaving] = useState(false);

  return (
    <AdminModal
      show={show && Boolean(stop)}
      onClose={onClose}
      loading={saving}
      title={
        <span className="admin-row-gap-sm">
          <Clock size={18} className="admin-text-primary" />
          <span>Điều chỉnh giờ dự kiến</span>
        </span>
      }
    >
      {show && stop && (
        <AdjustTimeForm
          key={stop._id}
          journeyId={journeyId}
          stop={stop}
          onClose={onClose}
          onSuccess={onSuccess}
          onSavingChange={setSaving}
        />
      )}
    </AdminModal>
  );
}

export default AdjustTimeModal;
