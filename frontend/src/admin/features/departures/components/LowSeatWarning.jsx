import React from 'react';
import { AlertTriangle, Ban } from 'lucide-react';

/**
 * LowSeatWarning — Badge cảnh báo lịch khởi hành gần hết chỗ hoặc đã hết chỗ (II.3 #6).
 */
function LowSeatWarning({ departure }) {
  if (!departure) return null;

  const total = Number(departure.total_slots || 0);
  const remaining =
    departure.remaining_slots ??
    departure.available_slots ??
    Math.max(0, total - Number(departure.booked_slots || 0) - Number(departure.reserved_slots || 0));

  const isClosedOrCancelled = ['CLOSED', 'CANCELLED', 'COMPLETED'].includes(departure.status);
  if (isClosedOrCancelled) return null;

  const isFull = departure.is_full ?? (departure.status === 'FULL' || remaining <= 0);
  if (isFull) {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: '2px 8px',
          borderRadius: '999px',
          fontSize: '0.72rem',
          fontWeight: 700,
          backgroundColor: 'var(--admin-danger-soft)',
          color: 'var(--admin-danger-hover)',
          border: '1px solid var(--admin-danger-border)',
          whiteSpace: 'nowrap',
        }}
        title="Đợt khởi hành đã hết chỗ trống"
      >
        <Ban size={12} />
        <span>Đã hết chỗ</span>
      </span>
    );
  }

  const isLowSeat =
    departure.is_low_seat ??
    (departure.status === 'OPEN' &&
      remaining > 0 &&
      (remaining <= 5 || (total > 0 && remaining / total <= 0.2)));

  if (!isLowSeat) return null;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '2px 8px',
        borderRadius: '999px',
        fontSize: '0.72rem',
        fontWeight: 700,
        backgroundColor: 'var(--admin-accent-soft)',
        color: 'var(--admin-accent-hover)',
        border: '1px solid var(--admin-accent-border)',
        whiteSpace: 'nowrap',
      }}
      title="Lịch khởi hành sắp hết chỗ — cần theo dõi và điều phối thêm đợt nếu cần"
    >
      <AlertTriangle size={12} />
      <span>Sắp hết chỗ ({remaining})</span>
    </span>
  );
}

export default LowSeatWarning;
