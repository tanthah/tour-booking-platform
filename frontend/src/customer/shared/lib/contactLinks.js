function normalizeExternalUrl(rawUrl) {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!trimmed) return '';
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function normalizePhoneInfo(rawPhone) {
  const trimmed = typeof rawPhone === 'string' ? rawPhone.trim() : '';
  if (!trimmed) {
    return {
      phoneDisplay: '',
      telHref: '',
    };
  }
  const cleaned = trimmed.replace(/[^\d+]/g, '');
  return {
    phoneDisplay: trimmed,
    telHref: cleaned ? `tel:${cleaned}` : '',
  };
}

/**
 * Chuẩn hóa thông tin liên hệ và mạng xã hội từ cấu hình `settings` trong cơ sở dữ liệu.
 * Nếu dữ liệu không tồn tại hoặc lỗi tải từ DB thì để trống.
 */
export function getCustomerContactLinks(settings) {
  const { phoneDisplay, telHref } = normalizePhoneInfo(settings?.phone);
  return {
    facebookUrl: normalizeExternalUrl(settings?.facebook_url),
    youtubeUrl: normalizeExternalUrl(settings?.youtube_url),
    instagramUrl: normalizeExternalUrl(settings?.instagram_url),
    phoneDisplay,
    telHref,
    email: typeof settings?.email === 'string' ? settings.email.trim() : '',
    address: typeof settings?.address === 'string' ? settings.address.trim() : '',
  };
}
