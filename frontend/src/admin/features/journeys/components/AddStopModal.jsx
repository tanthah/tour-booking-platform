import { useState } from 'react';
import { MapPin } from 'lucide-react';
import { addStop } from '../api/journeys.api';
import JourneyMap from './AdminJourneyMap';
import AddressAutocomplete from './AddressAutocomplete';
import { AdminModal, GlobalAlert } from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError } from '../../../shared/lib/error-handler';

function AddStopForm({ journeyId, stops, onClose, onSuccess, onSavingChange }) {
  const { showSuccess } = useAdminFeedback();
  const first = stops[0];

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [latitude, setLatitude] = useState(first ? String(first.latitude) : '16.0544');
  const [longitude, setLongitude] = useState(first ? String(first.longitude) : '108.2022');
  const [dayNumber, setDayNumber] = useState(1);
  const [plannedStart, setPlannedStart] = useState('');
  const [plannedEnd, setPlannedEnd] = useState('');
  const [insertAfterStopId, setInsertAfterStopId] = useState('');
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [panTrigger, setPanTrigger] = useState(0);

  const handleMapClick = ({ lat, lng }) => {
    setLatitude(String(lat));
    setLongitude(String(lng));
  };

  const handleAddressSelect = ({ name: placeName, address: fullAddr, lat, lng }) => {
    setAddress(fullAddr);
    setLatitude(String(lat));
    setLongitude(String(lng));
    if (!name.trim() && placeName) {
      setName(placeName);
    }
    setPanTrigger((prev) => prev + 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !reason.trim()) {
      setError('Vui lòng nhập đầy đủ Tên địa điểm và Lý do phát sinh.');
      return;
    }
    try {
      setSaving(true);
      onSavingChange(true);
      setError('');
      await addStop(journeyId, {
        name: name.trim(),
        address: address.trim(),
        description: description.trim(),
        latitude: Number(latitude),
        longitude: Number(longitude),
        day_number: Number(dayNumber) || 1,
        planned_start: plannedStart ? new Date(plannedStart).toISOString() : null,
        planned_end: plannedEnd ? new Date(plannedEnd).toISOString() : null,
        insert_after_stop_id: insertAfterStopId || null,
        reason: reason.trim(),
        note: note.trim(),
      });
      showSuccess('Đã thêm địa điểm phát sinh vào hành trình');
      onSuccess();
      onClose();
    } catch (err) {
      setError(parseAdminError(err, 'Không thể thêm điểm phát sinh.').message);
    } finally {
      setSaving(false);
      onSavingChange(false);
    }
  };

  const pickedCoords =
    !isNaN(Number(latitude)) && !isNaN(Number(longitude))
      ? { lat: Number(latitude), lng: Number(longitude) }
      : null;

  return (
    <form onSubmit={handleSubmit}>
      {error && <GlobalAlert variant="error" message={error} onDismiss={() => setError('')} />}

      <div className="row g-3">
        <div className="col-md-6 admin-stack-sm">
          <div>
            <label className="form-label">
              Tên địa điểm <span className="admin-text-danger">*</span>
            </label>
            <input
              type="text"
              className="form-control"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="form-label">
              Địa chỉ <span className="admin-text-muted">(gõ để tìm gợi ý)</span>
            </label>
            <AddressAutocomplete
              value={address}
              onChange={setAddress}
              onSelect={handleAddressSelect}
            />
          </div>

          <div>
            <label className="form-label">Mô tả ngắn</label>
            <textarea
              className="form-control"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="admin-grid-2">
            <div>
              <label className="form-label">
                Vĩ độ (Lat) <span className="admin-text-danger">*</span>
              </label>
              <input
                type="number"
                step="any"
                className="form-control"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="form-label">
                Kinh độ (Lng) <span className="admin-text-danger">*</span>
              </label>
              <input
                type="number"
                step="any"
                className="form-control"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="admin-grid-2">
            <div>
              <label className="form-label">Dự kiến bắt đầu</label>
              <input
                type="datetime-local"
                className="form-control"
                value={plannedStart}
                onChange={(e) => setPlannedStart(e.target.value)}
              />
            </div>
            <div>
              <label className="form-label">Dự kiến kết thúc</label>
              <input
                type="datetime-local"
                className="form-control"
                value={plannedEnd}
                onChange={(e) => setPlannedEnd(e.target.value)}
              />
            </div>
          </div>

          <div className="row g-2">
            <div className="col-4">
              <label className="form-label">Ngày thứ</label>
              <input
                type="number"
                min={1}
                className="form-control"
                value={dayNumber}
                onChange={(e) => setDayNumber(e.target.value)}
              />
            </div>
            <div className="col-8">
              <label className="form-label">Chèn vào vị trí</label>
              <select
                className="form-control"
                value={insertAfterStopId}
                onChange={(e) => setInsertAfterStopId(e.target.value)}
              >
                <option value="">-- Cuối hành trình --</option>
                {stops.map((s, idx) => (
                  <option key={s._id} value={s._id}>
                    Sau #{idx + 1}. {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="form-label admin-text-danger">
              Lý do phát sinh (Bắt buộc) *
            </label>
            <input
              type="text"
              className="form-control"
              placeholder="VD: Thời tiết xấu, đổi điểm tham quan thay thế..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="form-label">Ghi chú thêm</label>
            <input
              type="text"
              className="form-control"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <div className="col-md-6">
          <div className="admin-cell-sub" style={{ marginBottom: '6px' }}>
            Nhấp trực tiếp lên bản đồ để chọn tọa độ điểm phát sinh:
          </div>
          <JourneyMap
            stops={stops}
            onMapClick={handleMapClick}
            pickedCoords={pickedCoords}
            panTrigger={panTrigger}
            height="360px"
          />
        </div>
      </div>

      <div
        className="admin-row-gap-sm"
        style={{
          justifyContent: 'flex-end',
          marginTop: '16px',
          paddingTop: '12px',
          borderTop: '1px solid var(--admin-border)',
        }}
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
          {saving ? 'Đang thêm...' : 'Thêm điểm phát sinh'}
        </button>
      </div>
    </form>
  );
}

function AddStopModal({ show, journeyId, stops = [], onClose, onSuccess }) {
  const [saving, setSaving] = useState(false);

  return (
    <AdminModal
      show={show}
      onClose={onClose}
      size="xl"
      loading={saving}
      title={
        <span className="admin-row-gap-sm">
          <MapPin size={18} className="admin-text-accent" />
          <span>Thêm địa điểm phát sinh</span>
        </span>
      }
    >
      {show && (
        <AddStopForm
          journeyId={journeyId}
          stops={stops}
          onClose={onClose}
          onSuccess={onSuccess}
          onSavingChange={setSaving}
        />
      )}
    </AdminModal>
  );
}

export default AddStopModal;
