/**
 * Re-export tạm (Phase 1 -> xóa ở Phase 25) để giữ tương thích ngược cho các module cũ.
 * Module mới hãy import trực tiếp từ app.config.js, jwt.config.js, database.config.js,
 * mail.config.js, cloudinary.config.js hoặc zalopay.config.js.
 */
const appConfig = require('./app.config');
const jwtConfig = require('./jwt.config');

module.exports = {
  PORT: appConfig.PORT,
  NODE_ENV: appConfig.NODE_ENV,
  MONGO_URI: process.env.MONGO_URI,
  JWT_SECRET: jwtConfig.JWT_SECRET,
  JWT_EXPIRES_IN: jwtConfig.JWT_EXPIRES_IN,
  MAIL_HOST: process.env.MAIL_HOST,
  MAIL_PORT: process.env.MAIL_PORT,
  MAIL_USER: process.env.MAIL_USER,
  MAIL_PASS: process.env.MAIL_PASS,
  MAIL_FROM: process.env.MAIL_FROM,
  FRONTEND_URL: appConfig.FRONTEND_URL,
  APP_TIMEZONE: appConfig.APP_TIMEZONE,
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
  LEGACY_STAFF_FALLBACK: appConfig.LEGACY_STAFF_FALLBACK,
};
