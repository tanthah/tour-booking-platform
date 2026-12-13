const mongoose = require('mongoose');

const BRAND_NAME = 'TourGo';
const DEFAULT_CONTACT = Object.freeze({
  brandName: BRAND_NAME,
  phone: '',
  email: '',
  address: '',
  logoUrl: '',
});

function isSafeHttpsUrl(value) {
  if (!value || typeof value !== 'string') return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Đọc trực tiếp thông tin liên hệ & logo từ collection `Setting` trong cơ sở dữ liệu.
 * Nếu không có dữ liệu hoặc lỗi truy vấn DB thì để trống phone/email/address/logoUrl.
 */
async function getBrandSettings() {
  let setting = null;
  if (mongoose.connection.readyState === 1) {
    try {
      const Setting = mongoose.models.Setting || require('../../modules/settings/models/setting.model');
      setting = await Setting.findOne().select('phone email address logo_url').lean();
    } catch {
      setting = null;
    }
  }

  return {
    brandName: BRAND_NAME,
    phone: typeof setting?.phone === 'string' ? setting.phone.trim() : '',
    email: typeof setting?.email === 'string' ? setting.email.trim() : '',
    address: typeof setting?.address === 'string' ? setting.address.trim() : '',
    logoUrl: isSafeHttpsUrl(setting?.logo_url) ? setting.logo_url.trim() : '',
  };
}

function invalidateBrandSettingsCache() {
  // Giữ lại để tương thích ngược; getBrandSettings luôn đọc trực tiếp từ cơ sở dữ liệu.
}

module.exports = {
  BRAND_NAME,
  DEFAULT_CONTACT,
  getBrandSettings,
  invalidateBrandSettingsCache,
};
