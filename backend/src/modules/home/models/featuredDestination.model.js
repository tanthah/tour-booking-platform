const mongoose = require('mongoose');

/**
 * FeaturedDestination Schema - Quản lý các thẻ Danh mục điểm đến dưới Banner Trang Chủ
 * Hỗ trợ tối đa 10 thẻ đang hiển thị (không tính thẻ đang ẩn), liên kết tới Category (cha/con), Điểm đến chính của Tour, hoặc URL tùy chỉnh
 */
const featuredDestinationSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Tên hiển thị điểm đến là bắt buộc'],
      trim: true,
      maxlength: [100, 'Tên hiển thị không quá 100 ký tự'],
    },
    subtitle: {
      type: String,
      default: '',
      trim: true,
      maxlength: [150, 'Mô tả ngắn không quá 150 ký tự'],
    },
    image_url: {
      type: String,
      required: [true, 'Ảnh đại diện điểm đến là bắt buộc'],
      trim: true,
    },
    image_public_id: {
      type: String,
      default: '',
      trim: true,
    },
    // Loại liên kết: CATEGORY (danh mục cha/con), DESTINATION (điểm đến chính của tour), CUSTOM_URL
    link_type: {
      type: String,
      enum: ['CATEGORY', 'DESTINATION', 'CUSTOM_URL'],
      required: [true, 'Loại liên kết là bắt buộc'],
      default: 'CATEGORY',
    },
    // Giá trị liên kết: tên điểm đến (khi DESTINATION), URL (khi CUSTOM_URL), hoặc ID category
    link_value: {
      type: String,
      default: '',
      trim: true,
      maxlength: [300, 'Giá trị liên kết không quá 300 ký tự'],
    },
    category_ref: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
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

featuredDestinationSchema.index({ is_active: 1, sort_order: 1 });

const FeaturedDestination = mongoose.model('FeaturedDestination', featuredDestinationSchema);

module.exports = FeaturedDestination;
