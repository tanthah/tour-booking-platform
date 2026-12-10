/**
 * Bộ helper định dạng dữ liệu thống nhất cho phân hệ Khách hàng TourGo (v2.0).
 * - Tiền tệ: 1.500.000 đ (dấu chấm hàng nghìn + 1 khoảng trắng + đ thường)
 * - Ngày: DD/MM/YYYY | Giờ: HH:mm | Ngày giờ: HH:mm, DD/MM/YYYY (GMT+7 Asia/Ho_Chi_Minh)
 */

import { formatRelativeTime as sharedFormatRelativeTime } from '../../../shared/utils/formatRelativeTime';

const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';

export function formatCurrency(amount, { fallback = '0 đ' } = {}) {
  if (amount === null || amount === undefined || amount === '') return fallback;
  const num = Number(amount);
  if (!Number.isFinite(num)) return fallback;
  return `${Math.round(num).toLocaleString('vi-VN')} đ`;
}

export function formatDate(value, fallback = '') {
  if (!value) return fallback;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: VN_TIMEZONE,
  });
}

export function formatTime(value, fallback = '') {
  if (!value) return fallback;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: VN_TIMEZONE,
  });
}

export function formatDateTime(value, fallback = '') {
  if (!value) return fallback;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return `${formatTime(date)}, ${formatDate(date)}`;
}

export function formatRelativeTime(value) {
  return sharedFormatRelativeTime(value);
}
