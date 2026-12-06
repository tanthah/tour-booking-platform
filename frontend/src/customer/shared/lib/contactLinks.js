const DEFAULT_CONTACT = {
  facebookUrl: 'https://facebook.com',
  youtubeUrl: 'https://youtube.com',
  instagramUrl: 'https://instagram.com',
  phoneDisplay: '0867.208.239',
  phoneDial: '0867208239',
  email: 'support@tourgo.vn',
  address: 'Số 123 Nguyễn Văn Cừ, Long Biên, Hà Nội',
};

function normalizeExternalUrl(rawUrl, fallbackUrl) {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!trimmed) return fallbackUrl;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return fallbackUrl;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function normalizePhoneInfo(rawPhone) {
  const trimmed = typeof rawPhone === 'string' ? rawPhone.trim() : '';
  const phoneDisplay = trimmed || DEFAULT_CONTACT.phoneDisplay;
  const dialSource = trimmed || DEFAULT_CONTACT.phoneDial;
  const cleaned = dialSource.replace(/[^\d+]/g, '') || DEFAULT_CONTACT.phoneDial;
  return {
    phoneDisplay,
    telHref: `tel:${cleaned}`,
  };
}

/**
 * Chuẩn hóa thông tin liên hệ và mạng xã hội từ cấu hình `settings` của Admin.
 */
export function getCustomerContactLinks(settings) {
  const { phoneDisplay, telHref } = normalizePhoneInfo(settings?.phone);
  return {
    facebookUrl: normalizeExternalUrl(settings?.facebook_url, DEFAULT_CONTACT.facebookUrl),
    youtubeUrl: normalizeExternalUrl(settings?.youtube_url, DEFAULT_CONTACT.youtubeUrl),
    instagramUrl: normalizeExternalUrl(settings?.instagram_url, DEFAULT_CONTACT.instagramUrl),
    phoneDisplay,
    telHref,
    email: (typeof settings?.email === 'string' && settings.email.trim()) || DEFAULT_CONTACT.email,
    address: (typeof settings?.address === 'string' && settings.address.trim()) || DEFAULT_CONTACT.address,
  };
}
