import { Calendar, MapPin, Users, AlertTriangle, Ban } from 'lucide-react';
import StatusBadge from '../../../shared/components/StatusBadge';
import { formatDate } from '../../../shared/utils/formatters';

/**
 * DepartureCalendar — Hiển thị các đợt khởi hành sắp tới (gồm OPEN & FULL) kèm cảnh báo gần hết chỗ.
 */
const DepartureCalendar = ({ departures = [], selectedDeparture, onSelectDeparture }) => {
  if (!Array.isArray(departures) || departures.length === 0) {
    return null;
  }

  return (
    <div className="tour-tab-content-card mb-4">
      <h3 className="tour-section-heading">
        <Calendar size={20} style={{ color: '#0284c7' }} />
        <span>Lịch khởi hành sắp tới</span>
      </h3>
      <div className="d-flex flex-wrap gap-2">
        {departures.map((dep) => {
          const isSelected = selectedDeparture?._id === dep._id;
          const remaining =
            dep.remaining_slots ??
            dep.available_slots ??
            Math.max(0, (dep.total_slots || 0) - (dep.booked_slots || 0) - (dep.reserved_slots || 0));
          const isFull = dep.is_full ?? (dep.status === 'FULL' || remaining <= 0);
          const isLowSeat =
            !isFull &&
            (dep.is_low_seat ??
              (dep.status === 'OPEN' &&
                remaining > 0 &&
                (remaining <= 5 || (dep.total_slots > 0 && remaining / dep.total_slots <= 0.2))));

          const dateLabel = formatDate(dep.start_datetime || dep.departure_date, 'Liên hệ');

          let btnVariant = 'btn-outline-secondary';
          if (isSelected) {
            btnVariant = isFull ? 'btn-danger' : 'btn-primary';
          } else if (isFull) {
            btnVariant = 'btn-outline-danger';
          }

          return (
            <button
              key={dep._id}
              type="button"
              onClick={() => onSelectDeparture(dep)}
              className={`btn btn-sm text-start px-3 py-2 ${btnVariant}`}
              style={{
                borderRadius: '10px',
                minWidth: '185px',
                opacity: isFull && !isSelected ? 0.78 : 1,
              }}
            >
              <div className="fw-semibold d-flex align-items-center justify-content-between gap-2">
                <span className="d-inline-flex align-items-center gap-1">
                  <Calendar size={13} />
                  <span>{dateLabel}</span>
                </span>
                {isFull && (
                  <StatusBadge tone="danger" variant="tag">
                    Hết chỗ
                  </StatusBadge>
                )}
                {isLowSeat && (
                  <StatusBadge tone="warning" variant="tag">
                    Sắp hết
                  </StatusBadge>
                )}
              </div>
              {dep.meeting_point && (
                <div className="text-truncate mt-1" style={{ fontSize: '11.5px', opacity: 0.9, maxWidth: '200px' }}>
                  <MapPin size={11} className="me-1" />
                  {dep.meeting_point}
                </div>
              )}
              <div className="mt-1 d-flex align-items-center gap-1" style={{ fontSize: '11.5px' }}>
                {isFull ? (
                  <>
                    <Ban size={11} />
                    <span>Hết chỗ · Chọn ngày khác</span>
                  </>
                ) : isLowSeat ? (
                  <>
                    <AlertTriangle size={11} />
                    <span>Sắp hết: còn {remaining} chỗ</span>
                  </>
                ) : (
                  <>
                    <Users size={11} />
                    <span>Còn {remaining} chỗ</span>
                  </>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default DepartureCalendar;
