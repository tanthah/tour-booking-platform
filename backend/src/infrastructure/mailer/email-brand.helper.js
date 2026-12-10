const mongoose = require('mongoose');

const BRAND_NAME = 'TourGo';
const DEFAULT_CONTACT = Object.freeze({
  brandName: BRAND_NAME,
  phone: '0867.208.239',
  email: 'support@tourgo.vn',
  address: 'Số 123 Nguyễn Văn Cừ, Long Biên, Hà Nội',
  logoUrl: '',
});

const CACHE_TTL_MS = 5 * 60 * 1000;
let cachedSettings = null;
let cacheExpiresAt = 0;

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
 * Đọc thông tin liên hệ & logo từ collection `Setting` với cache ngắn 5 phút.
 * Fallback thống nhất với `contactLinks.js` của website Khách hàng.
 */
async function getBrandSettings() {
  const now = Date.now();
  if (cachedSettings && now < cacheExpiresAt) {
    return cachedSettings;
  }

  let setting = null;
  if (mongoose.connection.readyState === 1) {
    try {
      const Setting = mongoose.models.Setting || require('../../modules/settings/models/setting.model');
      setting = await Setting.findOne().select('phone email address logo_url').lean();
    } catch {
      setting = null;
    }
  }

  const resolved = {
    brandName: BRAND_NAME,
    phone: (setting?.phone || '').trim() || DEFAULT_CONTACT.phone,
    email: (setting?.email || '').trim() || DEFAULT_CONTACT.email,
    address: (setting?.address || '').trim() || DEFAULT_CONTACT.address,
    logoUrl: isSafeHttpsUrl(setting?.logo_url) ? setting.logo_url.trim() : '',
  };

  cachedSettings = resolved;
  cacheExpiresAt = now + CACHE_TTL_MS;
  return resolved;
}

function invalidateBrandSettingsCache() {
  cachedSettings = null;
  cacheExpiresAt = 0;
}

module.exports = {
  BRAND_NAME,
  DEFAULT_CONTACT,
  getBrandSettings,
  invalidateBrandSettingsCache,
};
