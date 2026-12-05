// Đảm bảo biến môi trường đã được nạp trước khi kiểm tra
require('./app.config');

/**
 * Danh sách biến môi trường bắt buộc cho vận hành hệ thống TourGo.
 * Mỗi mục hỗ trợ danh sách key tương đương (alias) để tương thích ngược.
 */
const REQUIRED_ENV_GROUPS = Object.freeze([
  { label: 'MONGO_URI', keys: ['MONGO_URI'] },
  { label: 'JWT_SECRET', keys: ['JWT_SECRET'] },
  { label: 'FRONTEND_URL', keys: ['FRONTEND_URL', 'CLIENT_URL'] },
  { label: 'MAIL_PASS (hoặc RESEND_API_KEY)', keys: ['MAIL_PASS', 'RESEND_API_KEY'] },
  { label: 'MAIL_FROM', keys: ['MAIL_FROM'] },
  { label: 'CLOUDINARY_CLOUD_NAME', keys: ['CLOUDINARY_CLOUD_NAME'] },
  { label: 'CLOUDINARY_API_KEY', keys: ['CLOUDINARY_API_KEY'] },
  { label: 'CLOUDINARY_API_SECRET', keys: ['CLOUDINARY_API_SECRET'] },
  { label: 'ZALOPAY_APP_ID', keys: ['ZALOPAY_APP_ID'] },
  { label: 'ZALOPAY_KEY1', keys: ['ZALOPAY_KEY1'] },
  { label: 'ZALOPAY_KEY2', keys: ['ZALOPAY_KEY2'] },
  { label: 'ZALOPAY_CALLBACK_URL', keys: ['ZALOPAY_CALLBACK_URL'] },
]);

/**
 * Biến môi trường khuyến nghị (có giá trị mặc định nhưng nên cấu hình tường minh)
 */
const RECOMMENDED_ENV_VARS = Object.freeze([
  'ZALOPAY_CREATE_ENDPOINT',
  'ZALOPAY_QUERY_ENDPOINT',
  'ZALOPAY_REFUND_ENDPOINT',
]);

const isNonEmpty = (value) => typeof value === 'string' && value.trim().length > 0;

/**
 * Kiểm tra fail-fast các biến môi trường bắt buộc lúc khởi động server.
 * @param {NodeJS.ProcessEnv|Record<string, string|undefined>} [envSource=process.env]
 * @returns {{ valid: true, warnings: string[] }}
 */
const validateEnv = (envSource = process.env) => {
  const missing = [];

  for (const group of REQUIRED_ENV_GROUPS) {
    const hasValue = group.keys.some((key) => isNonEmpty(envSource[key]));
    if (!hasValue) {
      missing.push(group.label);
    }
  }

  if (missing.length > 0) {
    const error = new Error(
      `Thiếu biến môi trường bắt buộc (${missing.length}): ${missing.join(', ')}. ` +
        'Vui lòng kiểm tra file .env (đối chiếu .env.example) trước khi khởi động server.'
    );
    error.code = 'ENV_VALIDATION_FAILED';
    error.missingVars = missing;
    throw error;
  }

  const warnings = [];
  for (const key of RECOMMENDED_ENV_VARS) {
    if (!isNonEmpty(envSource[key])) {
      warnings.push(key);
    }
  }

  return { valid: true, warnings };
};

module.exports = {
  REQUIRED_ENV_GROUPS,
  RECOMMENDED_ENV_VARS,
  validateEnv,
};
