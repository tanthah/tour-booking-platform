const mongoose = require('mongoose');

/**
 * HomeBanner Schema - Quản lý danh sách ảnh Banner trượt (Carousel) trên Trang Chủ
 * Hỗ trợ tối đa 8 ảnh banner, chỉ lưu thông tin ảnh, thứ tự và trạng thái hiển thị
 */
const homeBannerSchema = new mongoose.Schema(
  {
    image_url: {
      type: String,
      required: [true, 'Ảnh banner là bắt buộc'],
      trim: true,
    },
    image_public_id: {
      type: String,
      default: '',
      trim: true,
    },
    sort_order: {
      type: Number,
      default: 0,
    },
    is_active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

homeBannerSchema.index({ is_active: 1, sort_order: 1 });

const HomeBanner = mongoose.model('HomeBanner', homeBannerSchema);

module.exports = HomeBanner;
