const PageBanner = require('../models/pageBanner.model');
const { PAGE_BANNER_KEYS } = require('../models/pageBanner.model');
const {
  extractPublicIdFromUrl,
  resolvePublicId,
  cleanupRemovedImages,
  safeDeleteFromCloudinary,
} = require('../../../infrastructure/storage/cloudinary.service');

const normalizePageKey = (pageKey) => {
  const normalized = String(pageKey || '').trim().toLowerCase();
  if (!PAGE_BANNER_KEYS.includes(normalized)) {
    const error = new Error(`Trang banner "${pageKey}" không hợp lệ`);
    error.statusCode = 400;
    throw error;
  }
  return normalized;
};

class PageBannerService {
  /**
   * Lấy ảnh banner đang bật của một trang cụ thể cho website khách hàng
   */
  async getPublicPageBanner(pageKey) {
    const key = normalizePageKey(pageKey);
    return PageBanner.findOne({ page_key: key, is_active: true }).lean();
  }

  /**
   * Lấy toàn bộ cấu hình banner từng trang cho trang quản trị
   */
  async getAllPageBanners() {
    return PageBanner.find({ page_key: { $in: PAGE_BANNER_KEYS } })
      .sort({ page_key: 1 })
      .lean();
  }

  /**
   * Tạo mới hoặc cập nhật ảnh banner (duy nhất 1 ảnh) cho từng trang và dọn ảnh Cloudinary cũ
   */
  async upsertPageBanner(pageKey, payload = {}) {
    const key = normalizePageKey(pageKey);
    const existing = await PageBanner.findOne({ page_key: key });

    const hasIncomingUrl = payload.image_url !== undefined;
    const nextImageUrl = hasIncomingUrl ? String(payload.image_url).trim() : existing?.image_url || '';

    if (!nextImageUrl) {
      const error = new Error(
        existing ? 'Ảnh banner không được để trống' : 'Vui lòng tải lên ảnh banner'
      );
      error.statusCode = 400;
      throw error;
    }

    const oldEntries = existing
      ? [{ url: existing.image_url, public_id: existing.image_public_id }]
      : [];

    const banner = existing || new PageBanner({ page_key: key });

    if (hasIncomingUrl || !existing) {
      const urlChanged = !existing || nextImageUrl !== existing.image_url;
      banner.image_url = nextImageUrl;
      if (payload.image_public_id !== undefined) {
        banner.image_public_id = String(payload.image_public_id || '').trim();
      } else if (urlChanged) {
        banner.image_public_id = extractPublicIdFromUrl(nextImageUrl) || '';
      }
    } else if (payload.image_public_id !== undefined) {
      banner.image_public_id = String(payload.image_public_id || '').trim();
    }

    if (payload.is_active !== undefined) {
      banner.is_active = Boolean(payload.is_active);
    } else if (!existing) {
      banner.is_active = true;
    }

    await banner.save();

    if (oldEntries.length > 0) {
      const newEntries = [{ url: banner.image_url, public_id: banner.image_public_id }];
      await cleanupRemovedImages(oldEntries, newEntries);
    }

    return banner;
  }

  /**
   * Xóa banner tùy chỉnh của trang khỏi DB và dọn ảnh trên Cloudinary
   */
  async deletePageBanner(pageKey) {
    const key = normalizePageKey(pageKey);
    const banner = await PageBanner.findOne({ page_key: key });
    if (!banner) {
      const error = new Error('Banner trang chưa được cấu hình');
      error.statusCode = 404;
      throw error;
    }

    const imagePublicId = resolvePublicId(banner.image_url, banner.image_public_id);
    await banner.deleteOne();

    if (imagePublicId) {
      await safeDeleteFromCloudinary(imagePublicId);
    }

    return { message: 'Xóa banner trang thành công' };
  }
}

module.exports = new PageBannerService();
