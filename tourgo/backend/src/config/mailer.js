/**
 * Re-export tạm (Phase 1 -> xóa ở Phase 25).
 * Module mới hãy import từ ./mail.config.
 */
const { getResendClient, sendMail } = require('./mail.config');

module.exports = { getResendClient, sendMail };
