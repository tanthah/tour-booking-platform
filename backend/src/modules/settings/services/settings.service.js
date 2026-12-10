const Setting = require('../models/setting.model');
const {
  extractPublicIdFromUrl,
  cleanupRemovedImages,
  deleteFromCloudinary,
} = require('../../../infrastructure/storage/cloudinary.service');

/**
 * SettingsService — Xử lý logic nghiệp vụ cài đặt chung website (`settings`)
 * Đảm nhận truy vấn DB và dọn ảnh logo Cloudinary cũ khi thay đổi logo (MED-01).
 */
class SettingsService {
  /**
   * Lấy thông tin cài đặt chung hiện tại (tự khởi tạo bản ghi mặc định nếu chưa có)
   */
  async getSettings() {
    let settings = await Setting.findOne();
    if (!settings) {
      settings = await Setting.create({});
    }
    return settings;
  }

  /**
   * Cập nhật thông tin cài đặt chung và dọn ảnh logo cũ trên Cloudinary nếu đổi logo
   * @param {object} payload Dữ liệu cập nhật từ Admin
   */
  async updateSettings(payload = {}) {
    const {
      logo_url,
      logo_public_id,
      phone,
      email,
      address,
      facebook_url,
      instagram_url,
      youtube_url,
      notification_sound_url,
      notification_sound_public_id,
    } = payload;

    let settings = await Setting.findOne();
    if (!settings) {
      settings = new Setting();
    }

    const oldLogoEntries = [{ url: settings.logo_url, public_id: settings.logo_public_id }];
    const oldSoundPublicId = settings.notification_sound_public_id || '';

    if (logo_url !== undefined) {
      const logoChanged = logo_url !== settings.logo_url;
      settings.logo_url = logo_url;
      if (logo_public_id !== undefined) {
        settings.logo_public_id = logo_public_id || '';
      } else if (logoChanged) {
        settings.logo_public_id = extractPublicIdFromUrl(logo_url) || '';
      }
    } else if (logo_public_id !== undefined) {
      settings.logo_public_id = logo_public_id || '';
    }

    if (phone !== undefined) settings.phone = phone;
    if (email !== undefined) settings.email = email;
    if (address !== undefined) settings.address = address;
    if (facebook_url !== undefined) settings.facebook_url = facebook_url;
    if (instagram_url !== undefined) settings.instagram_url = instagram_url;
    if (youtube_url !== undefined) settings.youtube_url = youtube_url;
    if (notification_sound_url !== undefined) {
      settings.notification_sound_url = notification_sound_url;
      if (notification_sound_public_id !== undefined) {
        settings.notification_sound_public_id = notification_sound_public_id || '';
      } else if (!notification_sound_url) {
        settings.notification_sound_public_id = '';
      }
    } else if (notification_sound_public_id !== undefined) {
      settings.notification_sound_public_id = notification_sound_public_id || '';
    }

    await settings.save();

    const newLogoEntries = [{ url: settings.logo_url, public_id: settings.logo_public_id }];
    await cleanupRemovedImages(oldLogoEntries, newLogoEntries);

    if (oldSoundPublicId && oldSoundPublicId !== settings.notification_sound_public_id) {
      deleteFromCloudinary(oldSoundPublicId, { resourceType: 'video' }).catch(() => {});
    }

    // Xóa cache footer email ngay khi Admin cập nhật thông tin liên hệ/logo
    try {
      const { invalidateBrandSettingsCache } = require('../../../infrastructure/mailer/email-brand.helper');
      invalidateBrandSettingsCache();
    } catch {
      // Bỏ qua nếu helper chưa được nạp
    }

    return settings;
  }
}

module.exports = new SettingsService();
