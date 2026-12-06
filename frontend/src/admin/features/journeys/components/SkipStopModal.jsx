import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { skipStop } from '../api/journeys.api';
import { AdminModal, GlobalAlert } from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError } from '../../../shared/lib/error-handler';

function SkipStopForm({ journeyId, stop, onClose, onSuccess, onSavingChange }) {
  const { showSuccess } = useAdminFeedback();

  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('Bắt buộc phải nhập lý do khi bỏ qua địa điểm.');
      return;
    }
    try {
      setSaving(true);
      onSavingChange(true);
      setError('');
      await skipStop(journeyId, stop._id, {
        reason: reason.trim(),
        note: note.trim(),
        version: stop.version,
      });
      showSuccess(`Đã bỏ qua địa điểm "${stop.name}"`);
      onSuccess();
      onClose();
    } catch (err) {
      setError(parseAdminError(err, 'Không thể bỏ qua điểm dừng.').message);
    } finally {
      setSaving(false);
      onSavingChange(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="admin-stack-sm">
      <div className="admin-warning-box">
        <span>
          Bạn sắp bỏ qua địa điểm <strong>&ldquo;{stop.name}&rdquo;</strong>. Điểm bị bỏ qua sẽ
          không được tính vào số điểm hoàn thành và sẽ đồng bộ thông báo ngay cho khách hàng.
        </span>
      </div>

      {error && <GlobalAlert variant="error" message={error} onDismiss={() => setError('')} />}

      <div>
        <label className="form-label">
          Lý do bỏ qua (Bắt buộc) <span className="admin-text-danger">*</span>
        </label>
        <textarea
          className="form-control"
          rows={3}
          placeholder="VD: Địa điểm đóng cửa đột xuất / Mưa bão không thể di chuyển..."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          required
        />
      </div>

      <div>
        <label className="form-label">Ghi chú bổ sung</label>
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
        <button type="submit" className="btn btn-danger" disabled={saving}>
          {saving ? 'Đang xử lý...' : 'Xác nhận bỏ qua'}
        </button>
      </div>
    </form>
  );
}

function SkipStopModal({ show, journeyId, stop, onClose, onSuccess }) {
  const [saving, setSaving] = useState(false);

  return (
    <AdminModal
      show={show && Boolean(stop)}
      onClose={onClose}
      loading={saving}
      title={
        <span className="admin-row-gap-sm admin-text-danger">
          <AlertTriangle size={18} />
          <span>Xác nhận bỏ qua địa điểm</span>
        </span>
      }
    >
      {show && stop && (
        <SkipStopForm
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

export default SkipStopModal;
