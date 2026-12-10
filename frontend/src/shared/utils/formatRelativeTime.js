const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';

/**
 * Định dạng thời gian tương đối thống nhất cho cả Customer và Admin (GMT+7 Asia/Ho_Chi_Minh).
 * - < 1 phút: "Vừa xong"
 * - < 60 phút: "X phút trước"
 * - < 24 giờ: "X giờ trước"
 * - < 7 ngày: "X ngày trước"
 * - >= 7 ngày: "HH:mm, DD/MM/YYYY"
 */
export function formatRelativeTime(value) {
  if (!value) return 'Vừa xong';
  const date = value instanceof Date ? value : new Date(value);
  const ts = date.getTime();
  if (Number.isNaN(ts)) return 'Vừa xong';

  const diffMs = Date.now() - ts;
  if (diffMs < 60000) return 'Vừa xong';

  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 60) return `${diffMin} phút trước`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} ngày trước`;

  const timeStr = date.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: VN_TIMEZONE,
  });
  const dateStr = date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: VN_TIMEZONE,
  });
  return `${timeStr}, ${dateStr}`;
}

export default formatRelativeTime;
