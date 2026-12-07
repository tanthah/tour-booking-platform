import { MapPin, Clock, CheckCircle2, Navigation, SkipForward, PlusCircle, MessageSquare } from 'lucide-react';
import { STOP_STATUS_META, formatTimeVN, formatDateTimeVN } from '../constants/journeyConstants';
import StatusBadge from '../../../shared/components/StatusBadge';

function StopCard({ stop, index, isSelected, onSelect }) {
  const meta = STOP_STATUS_META[stop.status] || STOP_STATUS_META.PENDING;
  const isVisiting = stop.status === 'VISITING';
  const isTravelling = stop.status === 'TRAVELLING';
  const isSkipped = stop.status === 'SKIPPED';

  const statusIcon =
    stop.status === 'COMPLETED' ? (
      <CheckCircle2 size={13} aria-hidden="true" />
    ) : stop.status === 'TRAVELLING' ? (
      <Navigation size={13} aria-hidden="true" />
    ) : stop.status === 'SKIPPED' ? (
      <SkipForward size={13} aria-hidden="true" />
    ) : null;

  return (
    <div
      onClick={() => onSelect && onSelect(stop)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onSelect && onSelect(stop);
      }}
      className="p-3 rounded-3 mb-3 position-relative"
      style={{
        backgroundColor: isVisiting
          ? 'var(--cust-primary-soft)'
          : isSelected
          ? 'var(--cust-bg-page)'
          : 'var(--cust-surface)',
        border: isVisiting
          ? '2px solid var(--cust-primary)'
          : isTravelling
          ? '2px solid var(--cust-secondary)'
          : isSelected
          ? '1.5px solid var(--cust-text)'
          : '1px solid var(--cust-border)',
        boxShadow: isVisiting ? '0 8px 20px -4px var(--cust-primary-shadow)' : 'var(--cust-shadow-sm)',
        opacity: isSkipped ? 0.72 : 1,
        transition: 'all 0.2s ease',
        cursor: 'pointer',
      }}
    >
      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <span
            className="d-inline-flex align-items-center justify-content-center rounded-circle fw-bold text-white tabular-nums"
            style={{
              width: '28px',
              height: '28px',
              fontSize: '0.8125rem',
              backgroundColor: meta.markerBg,
              flexShrink: 0,
            }}
          >
            {index + 1}
          </span>
          <h3
            className="mb-0 fw-bold"
            style={{
              fontSize: '0.975rem',
              color: 'var(--cust-text)',
              textDecoration: isSkipped ? 'line-through' : 'none',
            }}
          >
            {stop.name}
          </h3>
          {stop.is_additional && (
            <StatusBadge tone="info" variant="tag" icon={<PlusCircle size={12} aria-hidden="true" />}>
              Phát sinh
            </StatusBadge>
          )}
        </div>

        <StatusBadge tone={meta.tone} icon={statusIcon}>
          {meta.label}
        </StatusBadge>
      </div>

      {stop.description && (
        <p className="mb-2 text-secondary" style={{ fontSize: '0.85rem', lineHeight: 1.55 }}>
          {stop.description}
        </p>
      )}

      {stop.address && (
        <div className="d-flex align-items-center gap-1 text-muted mb-2" style={{ fontSize: '0.8rem' }}>
          <MapPin size={14} color="var(--cust-primary)" style={{ flexShrink: 0 }} aria-hidden="true" />
          <span>{stop.address}</span>
        </div>
      )}

      <div className="d-flex flex-wrap gap-3 text-muted tabular-nums" style={{ fontSize: '0.8rem' }}>
        {(stop.planned_start || stop.planned_end) && (
          <div className="d-flex align-items-center gap-1">
            <Clock size={13} aria-hidden="true" />
            <span>
              Dự kiến: {formatTimeVN(stop.planned_start)} – {formatTimeVN(stop.planned_end)}
            </span>
          </div>
        )}
        {stop.departed_at && <span>Xuất phát: {formatTimeVN(stop.departed_at)}</span>}
        {stop.arrived_at && (
          <span className="fw-semibold" style={{ color: 'var(--cust-secondary)' }}>
            Đến nơi: {formatDateTimeVN(stop.arrived_at)}
          </span>
        )}
        {stop.completed_at && (
          <span className="text-success fw-semibold">Hoàn thành: {formatDateTimeVN(stop.completed_at)}</span>
        )}
      </div>

      {stop.status === 'SKIPPED' && stop.skipped_reason && (
        <div
          className="mt-2 px-2 py-1 rounded-2"
          style={{ backgroundColor: 'var(--cust-surface-subtle)', fontSize: '0.8rem', color: 'var(--cust-text-secondary)' }}
        >
          <strong>Lý do bỏ qua:</strong> {stop.skipped_reason}
        </div>
      )}

      {stop.note && (
        <div
          className="mt-2 px-2 py-1 rounded-2 d-flex align-items-start gap-1"
          style={{ backgroundColor: 'var(--cust-warning-soft)', fontSize: '0.8rem', color: '#854d0e' }}
        >
          <MessageSquare size={13} className="mt-1 flex-shrink-0" aria-hidden="true" />
          <span>{stop.note}</span>
        </div>
      )}
    </div>
  );
}

export default StopCard;

