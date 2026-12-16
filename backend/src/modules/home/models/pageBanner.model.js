const mongoose = require('mongoose');

const PAGE_BANNER_KEYS = Object.freeze(['promotions', 'news']);

/**
 * PageBanner Schema - Quản lý ảnh banner đơn (1 ảnh/trang) cho các trang phụ trên website khách hàng
 */
const pageBannerSchema = new mongoose.Schema(
  {
    page_key: {
      type: String,
      required: [true, 'Mã trang banner là bắt buộc'],
      unique: true,
      enum: {
        values: PAGE_BANNER_KEYS,
        message: 'Mã trang banner không hợp lệ',
      },
      trim: true,
      lowercase: true,
    },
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
    is_active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

const PageBanner = mongoose.model('PageBanner', pageBannerSchema);

module.exports = PageBanner;
module.exports.PAGE_BANNER_KEYS = PAGE_BANNER_KEYS;
