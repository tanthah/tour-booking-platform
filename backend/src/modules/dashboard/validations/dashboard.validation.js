const { query } = require('express-validator');

const ALLOWED_GRANULARITIES = ['day', 'month'];
const ALLOWED_PRESETS = ['7d', '30d', '90d', '12m', 'month'];
const MAX_RANGE_DAYS = 731;

const validateDashboardQuery = [
  query('preset')
    .optional()
    .isIn(ALLOWED_PRESETS)
    .withMessage(`preset chỉ chấp nhận: ${ALLOWED_PRESETS.join(', ')}`),

  query('granularity')
    .optional()
    .isIn(ALLOWED_GRANULARITIES)
    .withMessage(`granularity chỉ chấp nhận: ${ALLOWED_GRANULARITIES.join(', ')}`),

  query('from')
    .optional()
    .isISO8601()
    .withMessage('Tham số from phải là ngày hợp lệ theo chuẩn ISO 8601 (VD: 2026-01-01)'),

  query('to')
    .optional()
    .isISO8601()
    .withMessage('Tham số to phải là ngày hợp lệ theo chuẩn ISO 8601 (VD: 2026-01-31)')
    .custom((toValue, { req }) => {
      if (!req.query.from) return true;
      const fromDate = new Date(req.query.from);
      const toDate = new Date(toValue);
      if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) {
        return true;
      }
      if (fromDate > toDate) {
        throw new Error('Ngày bắt đầu (from) không được lớn hơn ngày kết thúc (to)');
      }
      const diffDays = Math.ceil((toDate.getTime() - fromDate.getTime()) / (24 * 60 * 60 * 1000));
      if (diffDays > MAX_RANGE_DAYS) {
        throw new Error(`Khoảng thời gian thống kê tối đa là ${MAX_RANGE_DAYS} ngày`);
      }
      return true;
    }),
];

module.exports = {
  ALLOWED_GRANULARITIES,
  ALLOWED_PRESETS,
  validateDashboardQuery,
};
