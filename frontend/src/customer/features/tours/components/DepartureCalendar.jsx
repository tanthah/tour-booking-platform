import { Calendar, MapPin, Users } from 'lucide-react';

/**
 * DepartureCalendar — Hiển thị các đợt khởi hành đang mở để khách xem nhanh và chọn ngày đi.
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
          const remaining = dep.available_slots ?? Math.max(
            0,
            (dep.total_slots || 0) - (dep.booked_slots || 0) - (dep.reserved_slots || 0)
          );
          const dateObj = new Date(dep.start_datetime || dep.departure_date);
          const dateLabel = Number.isNaN(dateObj.getTime())
            ? 'Liên hệ'
            : dateObj.toLocaleDateString('vi-VN');

          return (
            <button
              key={dep._id}
              type="button"
              onClick={() => onSelectDeparture(dep)}
              className={`btn btn-sm text-start px-3 py-2 ${isSelected ? 'btn-warning text-white' : 'btn-outline-secondary'}`}
              style={{ borderRadius: '10px', minWidth: '175px' }}
            >
              <div className="fw-semibold d-flex align-items-center gap-1">
                <Calendar size={13} />
                <span>{dateLabel}</span>
              </div>
              {dep.meeting_point && (
                <div className="text-truncate mt-1" style={{ fontSize: '11.5px', opacity: 0.9, maxWidth: '190px' }}>
                  <MapPin size={11} className="me-1" />
                  {dep.meeting_point}
                </div>
              )}
              <div className="mt-1 d-flex align-items-center gap-1" style={{ fontSize: '11.5px' }}>
                <Users size={11} />
                <span>{remaining > 0 ? `Còn ${remaining} chỗ` : 'Hết chỗ'}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default DepartureCalendar;
