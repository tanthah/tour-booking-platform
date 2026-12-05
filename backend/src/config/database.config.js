// Đảm bảo biến môi trường đã được nạp trước khi đọc MONGO_URI
require('./app.config');

const MONGO_URI = process.env.MONGO_URI || '';

const MONGOOSE_OPTIONS = Object.freeze({});

/**
 * Lấy cấu hình kết nối MongoDB từ biến môi trường (cấu hình thuần, không thực thi kết nối).
 */
const getDatabaseConfig = () => ({
  uri: process.env.MONGO_URI || MONGO_URI,
  options: { ...MONGOOSE_OPTIONS },
});

module.exports = {
  MONGO_URI,
  MONGOOSE_OPTIONS,
  getDatabaseConfig,
};
