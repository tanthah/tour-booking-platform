const crypto = require('crypto');

/**
 * Hàm sinh mã OTP số ngẫu nhiên gồm 6 chữ số bằng crypto module
 * @returns {string} Mã OTP 6 chữ số
 */
const generateOTP = () => {
  return crypto.randomInt(100000, 999999).toString();
};

module.exports = { generateOTP };
