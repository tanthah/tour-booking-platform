const HomeBanner = require('../models/homeBanner.model');
const {
  extractPublicIdFromUrl,
  resolvePublicId,
  cleanupRemovedImages,
  safeDeleteFromCloudinary,
} = require('../../../infrastructure/storage/cloudinary.service');

const MAX_BANNERS = 8;

class HomeBannerService {
  /**
   * Lấy danh sách ảnh banner đang bật để hiển thị trên trang chủ (tối đa 8 ảnh)
   */
  async getPublicBanners() {
    return HomeBanner.find({ is_active: true })
      .sort({ sort_order: 1, created_at: -1 })
      .limit(MAX_BANNERS)
      .lean();
  }

  /**
   * Lấy toàn bộ danh sách ảnh banner cho trang quản trị
   */
  async getAllBanners() {
    return HomeBanner.find({})
      .sort({ sort_order: 1, created_at: -1 })
      .lean();
  }

  /**
   * Tạo ảnh banner mới (giới hạn tối đa 8 ảnh)
   */
  async createBanner(data) {
    const count = await HomeBanner.countDocuments();
    if (count >= MAX_BANNERS) {
      const error = new Error(`Chỉ được phép tạo tối đa ${MAX_BANNERS} ảnh banner trang chủ`);
      error.statusCode = 400;
      throw error;
    }

    if (!data.image_url || !String(data.image_url).trim()) {
      const error = new Error('Vui lòng tải lên ảnh banner');
      error.statusCode = 400;
      throw error;
    }

    const banner = new HomeBanner({
      image_url: String(data.image_url).trim(),
      image_public_id: data.image_public_id || extractPublicIdFromUrl(data.image_url) || '',
      sort_order: Number(data.sort_order) || 0,
      is_active: data.is_active !== undefined ? Boolean(data.is_active) : true,
    });

    await banner.save();
    return banner;
  }

  /**
   * Cập nhật ảnh banner và dọn ảnh cũ trên Cloudinary nếu thay đổi
   */
  async updateBanner(bannerId, updateData) {
    const banner = await HomeBanner.findById(bannerId);
    if (!banner) {
      const error = new Error('Banner không tồn tại');
      error.statusCode = 404;
      throw error;
    }

    const oldEntries = [{ url: banner.image_url, public_id: banner.image_public_id }];

    if (updateData.image_url !== undefined) {
      banner.image_url = String(updateData.image_url).trim();
      banner.image_public_id =
        updateData.image_public_id !== undefined
          ? updateData.image_public_id || ''
          : extractPublicIdFromUrl(banner.image_url) || '';
    } else if (updateData.image_public_id !== undefined) {
      banner.image_public_id = updateData.image_public_id || '';
    }

    if (updateData.sort_order !== undefined) {
      banner.sort_order = Number(updateData.sort_order) || 0;
    }
    if (updateData.is_active !== undefined) {
      banner.is_active = Boolean(updateData.is_active);
    }

    if (!banner.image_url) {
      const error = new Error('Ảnh banner không được để trống');
      error.statusCode = 400;
      throw error;
    }

    await banner.save();

    const newEntries = [{ url: banner.image_url, public_id: banner.image_public_id }];
    await cleanupRemovedImages(oldEntries, newEntries);

    return banner;
  }

  /**
   * Xóa ảnh banner khỏi DB và dọn ảnh trên Cloudinary
   */
  async deleteBanner(bannerId) {
    const banner = await HomeBanner.findById(bannerId);
    if (!banner) {
      const error = new Error('Banner không tồn tại');
      error.statusCode = 404;
      throw error;
    }

    const imagePublicId = resolvePublicId(banner.image_url, banner.image_public_id);
    await banner.deleteOne();

    if (imagePublicId) {
      await safeDeleteFromCloudinary(imagePublicId);
    }

    return { message: 'Xóa banner thành công' };
  }
}

module.exports = new HomeBannerService();
