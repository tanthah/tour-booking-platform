import React from 'react';

/**
 * SeatProgress — Thanh tiến độ lấp đầy chỗ của một đợt khởi hành (Admin).
 */
function SeatProgress({ totalSlots = 0, bookedSlots = 0, reservedSlots = 0, availableSlots }) {
  const total = Math.max(0, Number(totalSlots) || 0);
  const booked = Math.max(0, Number(bookedSlots) || 0);
  const reserved = Math.max(0, Number(reservedSlots) || 0);
  const remaining =
    availableSlots !== undefined && availableSlots !== null
      ? Math.max(0, Number(availableSlots) || 0)
      : Math.max(0, total - booked - reserved);

  const used = Math.min(total, booked + reserved);
  const percent = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;

  let barColor = 'var(--admin-success-hover)';
  if (remaining <= 0 || percent >= 100) {
    barColor = 'var(--admin-danger-hover)';
  } else if (remaining <= 5 || percent >= 80) {
    barColor = 'var(--admin-accent)';
  }

  return (
    <div style={{ minWidth: '150px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '0.78rem',
          fontWeight: 600,
          marginBottom: '4px',
          color: 'var(--admin-text-secondary)',
        }}
      >
        <span>
          {used}/{total} chỗ ({percent}%)
        </span>
        <span style={{ color: remaining > 0 ? barColor : 'var(--admin-danger-hover)' }}>
          Còn {remaining}
        </span>
      </div>
      <div
        style={{
          height: '7px',
          width: '100%',
          backgroundColor: 'var(--admin-border)',
          borderRadius: '999px',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${percent}%`,
            backgroundColor: barColor,
            borderRadius: '999px',
            transition: 'width 0.25s ease',
          }}
        />
      </div>
      <div
        style={{
          display: 'flex',
          gap: '8px',
          marginTop: '3px',
          fontSize: '0.72rem',
          color: 'var(--admin-muted)',
        }}
      >
        <span>Đặt: {booked}</span>
        <span>·</span>
        <span>Giữ tạm: {reserved}</span>
      </div>
    </div>
  );
}

export default SeatProgress;
