const dotenv = require('dotenv');
const path = require('path');

// Nạp biến môi trường từ file .env ở thư mục gốc backend (chỉ chạy một lần khi module được require)
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

const parseCorsOrigins = (rawUrl) => {
  if (!rawUrl) return [];
  return String(rawUrl)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
};

const FRONTEND_URL = process.env.FRONTEND_URL || process.env.CLIENT_URL || '';

module.exports = {
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  API_PREFIX: process.env.API_PREFIX || '/api',
  API_V1_PREFIX: '/api/v1',
  FRONTEND_URL,
  CORS_ORIGINS: parseCorsOrigins(FRONTEND_URL),
  APP_TIMEZONE: process.env.APP_TIMEZONE || 'Asia/Ho_Chi_Minh',
  // Cờ tương thích ngược trong quá trình migration sang mô hình phòng ban
  LEGACY_STAFF_FALLBACK: process.env.LEGACY_STAFF_FALLBACK === 'true',
};
