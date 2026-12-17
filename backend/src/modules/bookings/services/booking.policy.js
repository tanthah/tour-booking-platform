/**
 * Booking Policy — Quản lý chính sách đặt tour, đặt cọc, hạn thanh toán và phí hủy
 */

const { APP_TIMEZONE } = require('../../../config/app.config');
const { BOOKING, PAYMENT, CANCELLATION } = require('../../../config/business.config');

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const vnDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: APP_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const getCalendarDateParts = (dateInput) => {
  if (!dateInput) return null;
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return null;

  const parts = vnDateFormatter.formatToParts(date);
  const year = Number(parts.find((p) => p.type === 'year')?.value);
  const month = Number(parts.find((p) => p.type === 'month')?.value);
  const day = Number(parts.find((p) => p.type === 'day')?.value);
  if (!year || !month || !day) return null;
  return { year, month, day };
};

const getTimezoneOffsetMs = (date, timeZone) => {
  const utcDate = new Date(date.toLocaleString('en-US', { timeZone: 'UTC' }));
  const tzDate = new Date(date.toLocaleString('en-US', { timeZone }));
  return tzDate.getTime() - utcDate.getTime();
};

const getDaysBeforeDeparture = (departureDate) => {
  const depParts = getCalendarDateParts(departureDate);
  const nowParts = getCalendarDateParts(new Date());
  if (!depParts || !nowParts) return 0;

  const depUtcMidnight = Date.UTC(depParts.year, depParts.month - 1, depParts.day);
  const nowUtcMidnight = Date.UTC(nowParts.year, nowParts.month - 1, nowParts.day);
  return Math.round((depUtcMidnight - nowUtcMidnight) / MS_PER_DAY);
};

const getDateDMinus = (departureDate, days) => {
  const depParts = getCalendarDateParts(departureDate);
  if (!depParts) return null;

  const targetUtcEnd = Date.UTC(
    depParts.year,
    depParts.month - 1,
    depParts.day - Number(days || 0),
    23,
    59,
    59,
    999
  );
  const offsetMs = getTimezoneOffsetMs(new Date(targetUtcEnd), APP_TIMEZONE);
  return new Date(targetUtcEnd - offsetMs);
};

/**
 * Trả về chính sách đặt tour dựa vào ngày khởi hành
 * - daysLeft <= 5: Chặn đặt tour (D-5 -> D-1)
 * - 6 <= daysLeft <= 18: Cho đặt tour, bắt buộc 100%, không cho cọc
 * - daysLeft >= 19: Cho đặt tour, cho phép cọc 30%, hạn thanh toán đủ là D-16
 */
const getBookingPolicy = (departureDate) => {
  const daysLeft = getDaysBeforeDeparture(departureDate);

  if (daysLeft <= BOOKING.CUTOFF_DAYS_BEFORE_DEPARTURE) {
    return {
      canBook: false,
      allowDeposit: false,
      daysLeft,
      requiredPaymentPercent: null,
      paymentDeadline: null,
      reason: `Tour khởi hành trong vòng ${BOOKING.CUTOFF_DAYS_BEFORE_DEPARTURE} ngày tới, hệ thống đã đóng nhận khách mới để chốt danh sách điều hành.`,
    };
  }

  if (daysLeft <= BOOKING.FULL_PAYMENT_ONLY_MAX_DAYS) {
    return {
      canBook: true,
      allowDeposit: false,
      daysLeft,
      requiredPaymentPercent: PAYMENT.FULL_PAYMENT_PERCENT,
      paymentDeadline: null,
      reason: `Tour khởi hành trong vòng ${BOOKING.CUTOFF_DAYS_BEFORE_DEPARTURE + 1}–${BOOKING.FULL_PAYMENT_ONLY_MAX_DAYS} ngày tới, quý khách vui lòng thanh toán toàn bộ ${PAYMENT.FULL_PAYMENT_PERCENT}% để đảm bảo dịch vụ.`,
    };
  }

  const deadline = getDateDMinus(departureDate, BOOKING.BALANCE_PAYMENT_DEADLINE_DAYS);
  return {
    canBook: true,
    allowDeposit: true,
    daysLeft,
    requiredPaymentPercent: PAYMENT.DEPOSIT_PERCENT,
    paymentDeadline: deadline,
    reason: '',
  };
};

const getCancelFeePercent = (departureDate) => {
  const daysLeft = getDaysBeforeDeparture(departureDate);

  for (const tier of CANCELLATION.FEE_TIERS) {
    if (tier.minDaysExclusive !== undefined && daysLeft > tier.minDaysExclusive) {
      return tier.feePercent;
    }
    const matchMin = tier.minDays === undefined || daysLeft >= tier.minDays;
    const matchMax = tier.maxDays === undefined || daysLeft <= tier.maxDays;
    if (tier.minDaysExclusive === undefined && matchMin && matchMax) {
      return tier.feePercent;
    }
  }
  return 100;
};

const calculateRefundAmount = (paidAmount, totalAmount, cancelFeePercent) => {
  const safePaid = Number(paidAmount) || 0;
  const safeTotal = Number(totalAmount) || 0;
  const cancelFeeAmount = Math.round((safeTotal * cancelFeePercent) / 100);
  const refundAmount = Math.max(0, safePaid - cancelFeeAmount);

  return {
    cancelFeePercent,
    cancelFeeAmount,
    refundAmount,
  };
};

const calculatePaymentDeadline = (departureDate) =>
  getDateDMinus(departureDate, BOOKING.BALANCE_PAYMENT_DEADLINE_DAYS);

module.exports = {
  getDaysBeforeDeparture,
  getDateDMinus,
  getBookingPolicy,
  getCancelFeePercent,
  calculateRefundAmount,
  calculatePaymentDeadline,
};
