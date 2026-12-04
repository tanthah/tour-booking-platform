const dotenv = require('dotenv');
const path = require('path');

// Khởi tạo dotenv để nạp các biến môi trường từ file .env ở thư mục gốc backend
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

// Export tập trung các biến môi trường (Environment Variables) của ứng dụng
module.exports = {
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGO_URI: process.env.MONGO_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  MAIL_HOST: process.env.MAIL_HOST,
  MAIL_PORT: process.env.MAIL_PORT,
  MAIL_USER: process.env.MAIL_USER,
  MAIL_PASS: process.env.MAIL_PASS,
  MAIL_FROM: process.env.MAIL_FROM,
  FRONTEND_URL: process.env.FRONTEND_URL || process.env.CLIENT_URL,
  // Cau hinh Cloudinary - dung de upload va quan ly anh
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
  // Cờ tương thích ngược trong quá trình migration sang mô hình phòng ban
  LEGACY_STAFF_FALLBACK: process.env.LEGACY_STAFF_FALLBACK === 'true',
};
