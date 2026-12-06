import { useState } from 'react';
import {
  Navigation,
  MapPin,
  CheckCircle2,
  SkipForward,
  Clock,
  RotateCcw,
  MessageSquare,
} from 'lucide-react';
import { STOP_STATUS_META, formatTimeVN, formatDateTimeVN } from '../constants/journeyConstants';
import { updateStopStatus, updateStopNote } from '../api/journeys.api';
import { StatusBadge } from '../../../shared/components';
import { parseAdminError } from '../../../shared/lib/error-handler';

function StopStatusControl({
  journeyId,
  journeyStatus,
  stop,
  index,
  hasActiveOtherStop,
  onUpdated,
  onOpenSkip,
  onOpenAdjustTime,
  onError,
}) {
  const [busy, setBusy] = useState(false);
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [noteInput, setNoteInput] = useState(stop.note || '');
  const [showExceptionForm, setShowExceptionForm] = useState(false);
  const [exceptionTarget, setExceptionTarget] = useState('PENDING');
  const [exceptionReason, setExceptionReason] = useState('');

  const meta = STOP_STATUS_META[stop.status] || STOP_STATUS_META.PENDING;
  const isJourneyActive = journeyStatus === 'IN_PROGRESS';
  const canEditSchedule = !['COMPLETED', 'CANCELLED'].includes(journeyStatus);

  const handleTransition = async (nextStatus) => {
    try {
      setBusy(true);
      await updateStopStatus(journeyId, stop._id, {
        status: nextStatus,
        version: stop.version,
      });
      onUpdated();
    } catch (err) {
      onError(parseAdminError(err, 'Không thể cập nhật trạng thái điểm.').message);
    } finally {
      setBusy(false);
    }
  };

  const handleExceptionSubmit = async (e) => {
    e.preventDefault();
    if (!exceptionReason.trim()) {
      onError('Bắt buộc nhập lý do khi điều chỉnh trạng thái ngoại lệ.');
      return;
    }
    try {
      setBusy(true);
      await updateStopStatus(journeyId, stop._id, {
        status: exceptionTarget,
        is_exception: true,
        reason: exceptionReason.trim(),
        version: stop.version,
      });
      setShowExceptionForm(false);
      setExceptionReason('');
      onUpdated();
    } catch (err) {
      onError(parseAdminError(err, 'Không thể thực hiện điều chỉnh ngoại lệ.').message);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveNote = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      await updateStopNote(journeyId, stop._id, {
        note: noteInput,
        reason: 'Nhân viên cập nhật ghi chú thực tế',
      });
      setShowNoteForm(false);
      onUpdated();
    } catch (err) {
      onError(parseAdminError(err, 'Không thể lưu ghi chú.').message);
    } finally {
      setBusy(false);
    }
  };

  const cardHighlight =
    stop.status === 'VISITING'
      ? 'admin-stop-card--visiting'
      : stop.status === 'TRAVELLING'
        ? 'admin-stop-card--travelling'
        : '';

  return (
    <div className={`admin-stop-card ${cardHighlight}`.trim()}>
      <div
        className="admin-kv-row"
        style={{ alignItems: 'flex-start', flexWrap: 'wrap', marginBottom: '8px' }}
      >
        <div className="admin-row-gap-sm">
          <span className={`admin-stop-badge-num admin-stop-badge-num--${meta.tone || 'neutral'}`}>
            {index + 1}
          </span>
          <div>
            <div className="admin-cell-strong" style={{ fontSize: '0.9375rem' }}>
              {stop.name}
            </div>
            {stop.address && <div className="admin-cell-sub">{stop.address}</div>}
          </div>
        </div>

        <StatusBadge status={stop.status} statusMap={STOP_STATUS_META} />
      </div>

      <div
        className="admin-row-gap-md admin-cell-sub"
        style={{ flexWrap: 'wrap', marginBottom: '8px' }}
      >
        {(stop.planned_start || stop.planned_end) && (
          <span>
            Dự kiến: {formatTimeVN(stop.planned_start)} – {formatTimeVN(stop.planned_end)}
          </span>
        )}
        {stop.arrived_at && <span>Đến: {formatDateTimeVN(stop.arrived_at)}</span>}
        {stop.completed_at && <span>Xong: {formatDateTimeVN(stop.completed_at)}</span>}
      </div>

      {stop.skipped_reason && (
        <div
          className="admin-subcard admin-subcard--muted admin-cell-sub"
          style={{ marginBottom: '8px' }}
        >
          <strong>Lý do bỏ qua:</strong> {stop.skipped_reason}
        </div>
      )}

      {stop.note && (
        <div className="admin-warning-box" style={{ marginBottom: '8px' }}>
          <span>
            <strong>Ghi chú:</strong> {stop.note}
          </span>
        </div>
      )}

      {/* Các nút thao tác chính (tối ưu cho điện thoại) */}
      <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap', marginTop: '8px' }}>
        {isJourneyActive && stop.status === 'PENDING' && (
          <button
            type="button"
            disabled={busy || hasActiveOtherStop}
            className="btn btn-sm btn-primary"
            onClick={() => handleTransition('TRAVELLING')}
            title={hasActiveOtherStop ? 'Hoàn thành điểm hiện tại trước khi di chuyển tiếp' : ''}
          >
            <Navigation size={15} /> Bắt đầu di chuyển đến
          </button>
        )}

        {isJourneyActive && stop.status === 'TRAVELLING' && (
          <button
            type="button"
            disabled={busy}
            className="btn btn-sm admin-btn-accent"
            onClick={() => handleTransition('VISITING')}
          >
            <MapPin size={15} /> Xác nhận đã đến
          </button>
        )}

        {isJourneyActive && stop.status === 'VISITING' && (
          <button
            type="button"
            disabled={busy}
            className="btn btn-sm btn-success"
            onClick={() => handleTransition('COMPLETED')}
          >
            <CheckCircle2 size={15} /> Hoàn thành điểm
          </button>
        )}

        {canEditSchedule && !['COMPLETED', 'SKIPPED'].includes(stop.status) && (
          <button
            type="button"
            disabled={busy}
            className="btn btn-sm btn-outline-danger"
            onClick={() => onOpenSkip(stop)}
          >
            <SkipForward size={14} /> Bỏ qua
          </button>
        )}

        {canEditSchedule && (
          <button
            type="button"
            disabled={busy}
            className="btn btn-sm btn-secondary"
            onClick={() => onOpenAdjustTime(stop)}
          >
            <Clock size={14} /> Sửa giờ
          </button>
        )}

        <button
          type="button"
          className="btn btn-sm btn-secondary"
          onClick={() => {
            setNoteInput(stop.note || '');
            setShowNoteForm(!showNoteForm);
          }}
        >
          <MessageSquare size={14} /> Ghi chú
        </button>

        {isJourneyActive && (
          <button
            type="button"
            className="btn btn-sm btn-warning"
            onClick={() => setShowExceptionForm(!showExceptionForm)}
          >
            <RotateCcw size={14} /> Điều chỉnh trạng thái
          </button>
        )}
      </div>

      {/* Form ghi chú nhanh */}
      {showNoteForm && (
        <form
          onSubmit={handleSaveNote}
          className="admin-subcard admin-subcard--muted"
          style={{ marginTop: '10px' }}
        >
          <div className="admin-row-gap-sm">
            <input
              type="text"
              className="form-control"
              placeholder="Nhập ghi chú sự kiện bất thường hoặc lưu ý..."
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
              Lưu
            </button>
          </div>
        </form>
      )}

      {/* Form sửa trạng thái nhầm / ngoại lệ */}
      {showExceptionForm && (
        <form
          onSubmit={handleExceptionSubmit}
          className="admin-subcard admin-subcard--muted"
          style={{ marginTop: '10px' }}
        >
          <div
            className="admin-cell-strong admin-text-accent"
            style={{ fontSize: '0.8rem', marginBottom: '8px' }}
          >
            Điều chỉnh trạng thái ngoại lệ (ví dụ khi bấm nhầm — bắt buộc lý do, lưu lịch sử)
          </div>
          <div className="row g-2">
            <div className="col-sm-4">
              <select
                className="form-control"
                value={exceptionTarget}
                onChange={(e) => setExceptionTarget(e.target.value)}
              >
                <option value="PENDING">Chưa đến</option>
                <option value="TRAVELLING">Đang di chuyển</option>
                <option value="VISITING">Đang tham quan</option>
                <option value="COMPLETED">Hoàn thành</option>
              </select>
            </div>
            <div className="col-sm-5">
              <input
                type="text"
                className="form-control"
                placeholder="Lý do điều chỉnh *"
                value={exceptionReason}
                onChange={(e) => setExceptionReason(e.target.value)}
                required
              />
            </div>
            <div className="col-sm-3">
              <button
                type="submit"
                className="btn btn-sm btn-warning w-100"
                disabled={busy}
              >
                Áp dụng
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

export default StopStatusControl;
