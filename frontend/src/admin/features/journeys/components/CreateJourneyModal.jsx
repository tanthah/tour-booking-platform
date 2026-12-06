import { useState, useEffect } from 'react';
import { Compass } from 'lucide-react';
import { getAvailableDeparturesAdmin, createJourneyAdmin } from '../api/journeys.api';
import { formatDateTimeVN } from '../constants/journeyConstants';
import { AdminModal, GlobalAlert } from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';

function CreateJourneyForm({ guides, onClose, onSuccess, onSavingChange }) {
  const { showSuccess } = useAdminFeedback();

  const [departures, setDepartures] = useState([]);
  const [departureId, setDepartureId] = useState('');
  const [guideId, setGuideId] = useState('');
  const [loadingDeps, setLoadingDeps] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoadingDeps(true);
        const res = await getAvailableDeparturesAdmin();
        if (active) setDepartures(res?.data || []);
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải danh sách đợt khởi hành.').message);
      } finally {
        if (active) setLoadingDeps(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!departureId) {
      setError('Vui lòng chọn đợt khởi hành.');
      return;
    }
    try {
      setSaving(true);
      onSavingChange(true);
      setError('');
      await createJourneyAdmin({
        departure_id: departureId,
        guide_id: guideId || null,
      });
      showSuccess('Khởi tạo hành trình thành công!');
      onSuccess();
      onClose();
    } catch (err) {
      setError(parseAdminError(err, 'Không thể khởi tạo hành trình.').message);
    } finally {
      setSaving(false);
      onSavingChange(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="admin-stack-sm">
      <p className="admin-cell-sub" style={{ margin: 0 }}>
        Hệ thống sẽ tự động sao chép lịch trình mẫu của Tour sang danh sách điểm dừng thực tế cho
        đợt khởi hành được chọn.
      </p>

      {error && <GlobalAlert variant="error" message={error} onDismiss={() => setError('')} />}

      <div>
        <label className="form-label">
          Đợt khởi hành <span className="admin-text-danger">*</span>
        </label>
        {loadingDeps ? (
          <div className="admin-cell-sub">Đang tải danh sách...</div>
        ) : (
          <select
            className="form-control"
            value={departureId}
            onChange={(e) => setDepartureId(e.target.value)}
            required
          >
            <option value="">-- Chọn đợt khởi hành --</option>
            {departures.map((d) => (
              <option key={d._id} value={d._id}>
                [{d.product_id?.code}] {d.product_id?.title} — {formatDateTimeVN(d.start_datetime)}{' '}
                ({d.booked_slots}/{d.total_slots} khách)
              </option>
            ))}
          </select>
        )}
      </div>

      <div>
        <label className="form-label">Phân công Hướng dẫn viên (tùy chọn)</label>
        <select
          className="form-control"
          value={guideId}
          onChange={(e) => setGuideId(e.target.value)}
        >
          <option value="">-- Phân công sau --</option>
          {guides.map((g) => (
            <option key={g._id} value={g._id}>
              {g.full_name} ({g.phone})
            </option>
          ))}
        </select>
      </div>

      <div className="admin-row-gap-sm" style={{ justifyContent: 'flex-end', marginTop: '8px' }}>
        <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
          Hủy
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving || loadingDeps}>
          {saving ? 'Đang khởi tạo...' : 'Khởi tạo hành trình'}
        </button>
      </div>
    </form>
  );
}

function CreateJourneyModal({ show, guides = [], onClose, onSuccess }) {
  const [saving, setSaving] = useState(false);

  return (
    <AdminModal
      show={show}
      onClose={onClose}
      loading={saving}
      title={
        <span className="admin-row-gap-sm">
          <Compass size={18} className="admin-text-primary" />
          <span>Khởi tạo Hành trình mới</span>
        </span>
      }
    >
      {show && (
        <CreateJourneyForm
          guides={guides}
          onClose={onClose}
          onSuccess={onSuccess}
          onSavingChange={setSaving}
        />
      )}
    </AdminModal>
  );
}

export default CreateJourneyModal;
