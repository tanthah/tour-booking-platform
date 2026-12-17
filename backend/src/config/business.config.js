/**
 * Hằng số nghiệp vụ tập trung cho hệ thống TourGo.
 * Khớp với booking.policy.js, payment.service.js và Pham_vi_chuc_nang_TourGo.md.
 */

const PAYMENT = Object.freeze({
  QR_EXPIRY_MINUTES: 15,
  QR_EXPIRY_MS: 15 * 60 * 1000,
  EXPIRE_JOB_INTERVAL_MS: 60 * 1000,
  DEPOSIT_PERCENT: 30,
  DEPOSIT_RATE: 0.3,
  FULL_PAYMENT_PERCENT: 100,
});

const BOOKING = Object.freeze({
  MAX_TOURS_PER_ORDER: 1,
  // Thời hạn giữ chỗ khi đơn chưa thanh toán (áp dụng cho cả FULL và DEPOSIT_30)
  UNPAID_HOLD_MINUTES: 30,
  UNPAID_HOLD_MS: 30 * 60 * 1000,
  // Chặn đặt tour trong vòng <= 5 ngày trước khởi hành (D-5 -> D-1)
  CUTOFF_DAYS_BEFORE_DEPARTURE: 5,
  // Từ 6 đến 18 ngày trước khởi hành: bắt buộc thanh toán 100%
  FULL_PAYMENT_ONLY_MAX_DAYS: 18,
  // Từ >= 19 ngày trước khởi hành: cho phép đặt cọc 30%, hạn thanh toán phần còn lại giữ nguyên D-16
  DEPOSIT_MIN_DAYS_BEFORE_DEPARTURE: 19,
  BALANCE_PAYMENT_DEADLINE_DAYS: 16,
});

const CANCELLATION = Object.freeze({
  // Thời hạn xử lý hoàn tiền tiêu chuẩn (ngày)
  REFUND_SLA_DAYS: 7,
  // Biểu phí hủy theo số ngày còn lại trước ngày khởi hành
  FEE_TIERS: Object.freeze([
    Object.freeze({ minDaysExclusive: 20, feePercent: 3 }),
    Object.freeze({ minDays: 16, maxDays: 20, feePercent: 25 }),
    Object.freeze({ minDays: 11, maxDays: 15, feePercent: 50 }),
    Object.freeze({ minDays: 6, maxDays: 10, feePercent: 75 }),
    Object.freeze({ maxDays: 5, feePercent: 100 }),
  ]),
});

const DEPARTURE = Object.freeze({
  // Ngưỡng cảnh báo lịch khởi hành gần hết chỗ
  LOW_SEAT_THRESHOLD_SLOTS: 5,
  LOW_SEAT_THRESHOLD_RATIO: 0.2,
});

const AUTH = Object.freeze({
  OTP_LENGTH: 6,
  OTP_EXPIRY_MINUTES: 2,
  OTP_EXPIRY_MS: 2 * 60 * 1000,
});

module.exports = Object.freeze({
  PAYMENT,
  BOOKING,
  CANCELLATION,
  DEPARTURE,
  AUTH,
});
