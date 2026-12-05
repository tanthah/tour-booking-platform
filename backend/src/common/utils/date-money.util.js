/**
 * Tiện ích xử lý ngày tháng và tiền tệ dùng chung (không chứa logic nghiệp vụ đặc thù).
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const parseValidDate = (input) => {
  if (!input) return null;
  const date = input instanceof Date ? new Date(input.getTime()) : new Date(input);
  return Number.isNaN(date.getTime()) ? null : date;
};

/**
 * Chuẩn hóa về đầu ngày (00:00:00.000) theo múi giờ local.
 */
const toStartOfDay = (input) => {
  const d = parseValidDate(input);
  if (!d) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
};

/**
 * Chuẩn hóa về cuối ngày (23:59:59.999) theo múi giờ local.
 */
const toEndOfDay = (input) => {
  const d = parseValidDate(input);
  if (!d) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
};

/**
 * Tính số ngày tròn giữa ngày đích và ngày mốc (mặc định là hôm nay).
 */
const getDaysDifference = (targetDate, fromDate = new Date()) => {
  const targetStart = toStartOfDay(targetDate);
  const fromStart = toStartOfDay(fromDate);
  if (!targetStart || !fromStart) return 0;
  return Math.round((targetStart.getTime() - fromStart.getTime()) / MS_PER_DAY);
};

/**
 * Lùi về trước `days` ngày và đặt mốc cuối ngày 23:59:59.999 (vd: hạn thanh toán D-16).
 */
const subtractDaysEndOfDay = (input, days) => {
  const d = parseValidDate(input);
  if (!d) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - Number(days || 0), 23, 59, 59, 999);
};

const pad2 = (value) => String(value).padStart(2, '0');

/**
 * Định dạng ngày kiểu Việt Nam (DD/MM/YYYY).
 */
const formatDateVN = (input) => {
  const d = parseValidDate(input);
  if (!d) return '';
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
};

/**
 * Định dạng ngày giờ kiểu Việt Nam (DD/MM/YYYY HH:mm).
 */
const formatDateTimeVN = (input) => {
  const d = parseValidDate(input);
  if (!d) return '';
  return `${formatDateVN(d)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

/**
 * Làm tròn số tiền VND về số nguyên.
 */
const roundMoney = (amount) => {
  const num = Number(amount);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num);
};

/**
 * Tính số tiền theo tỷ lệ phần trăm (hỗ trợ chế độ làm tròn round / ceil / floor).
 */
const calculatePercentAmount = (baseAmount, percent, rounding = 'round') => {
  const safeBase = Number(baseAmount) || 0;
  const safePercent = Number(percent) || 0;
  const raw = (safeBase * safePercent) / 100;
  if (rounding === 'ceil') return Math.ceil(raw);
  if (rounding === 'floor') return Math.floor(raw);
  return Math.round(raw);
};

/**
 * Định dạng tiền tệ VND (vd: "1.500.000 ₫").
 */
const formatVnd = (amount) => {
  const safe = roundMoney(amount);
  return `${new Intl.NumberFormat('vi-VN').format(safe)} ₫`;
};

module.exports = {
  MS_PER_DAY,
  parseValidDate,
  toStartOfDay,
  toEndOfDay,
  getDaysDifference,
  subtractDaysEndOfDay,
  formatDateVN,
  formatDateTimeVN,
  roundMoney,
  calculatePercentAmount,
  formatVnd,
};
