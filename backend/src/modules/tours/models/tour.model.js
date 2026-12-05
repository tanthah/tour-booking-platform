const mongoose = require('mongoose');

/**
 * Product (Tour) Schema — Quản lý dữ liệu Tour du lịch trong MongoDB
 * Trạng thái vòng đời: DRAFT → ACTIVE ↔ INACTIVE
 * Giá bán (sale_price) được backend tự tính từ original_price và discount_percent
 * Sức chứa & ngày khởi hành được quản lý ở TourDeparture (quan hệ 1-N)
 */
const tourSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Mã Tour là bắt buộc'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    title: {
      type: String,
      required: [true, 'Tên Tour là bắt buộc'],
      trim: true,
      maxlength: [255, 'Tên Tour không được quá 255 ký tự'],
    },
    category_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Danh mục Tour là bắt buộc'],
    },
    category: {
      type: String,
      enum: ['DOMESTIC', 'INTERNATIONAL'],
      default: null,
    },
    region: {
      type: String,
      default: null,
    },
    destination_location: {
      type: String,
      required: [true, 'Điểm đến là bắt buộc'],
      trim: true,
    },
    duration: {
      type: String,
      required: [true, 'Thời gian Tour là bắt buộc (VD: 2 Ngày 1 Đêm)'],
    },
    original_price: {
      type: Number,
      required: [true, 'Giá gốc là bắt buộc'],
      min: [0, 'Giá gốc phải >= 0'],
    },
    discount_percent: {
      type: Number,
      default: 0,
      min: [0, 'Phần trăm giảm phải >= 0'],
      max: [100, 'Phần trăm giảm phải <= 100'],
    },
    sale_price: {
      type: Number,
      min: [0, 'Giá bán phải >= 0'],
    },
    price_child: {
      type: Number,
      default: null,
      min: [0, 'Giá trẻ em phải >= 0'],
    },
    price_baby: {
      type: Number,
      default: null,
      min: [0, 'Giá em bé phải >= 0'],
    },
    is_flash_sale: {
      type: Boolean,
      default: false,
    },
    is_hot: {
      type: Boolean,
      default: false,
    },
    main_image: {
      type: String,
      required: [true, 'Ảnh đại diện Tour là bắt buộc'],
    },
    main_image_public_id: {
      type: String,
      default: null,
    },
    gallery: {
      type: [String],
      default: [],
    },
    gallery_public_ids: {
      type: [String],
      default: [],
    },
    content_html: {
      type: String,
      default: '',
    },
    itinerary: [
      {
        day_title: { type: String, required: true },
        description: { type: String, required: true },
        image: { type: String, default: '' },
        image_public_id: { type: String, default: '' },
        images: { type: [String], default: [] },
        images_public_ids: { type: [String], default: [] },
        order: { type: Number, default: 0 },
      },
    ],
    services_included: {
      type: [String],
      default: [],
    },
    services_excluded: {
      type: [String],
      default: [],
    },
    special_conditions: {
      type: String,
      default: '',
    },
    highlights: {
      type: [String],
      default: [],
    },
    notes: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['DRAFT', 'ACTIVE', 'INACTIVE'],
      default: 'DRAFT',
    },
    deleted_at: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

tourSchema.pre('save', function (next) {
  if (this.isModified('original_price') || this.isModified('discount_percent')) {
    const discount = this.discount_percent || 0;
    this.sale_price = Math.round((this.original_price * (100 - discount)) / 100);
  }
  next();
});

tourSchema.pre('findOneAndUpdate', function (next) {
  const update = this.getUpdate();
  if (update.original_price !== undefined || update.discount_percent !== undefined) {
    this._needRecalcPrice = true;
  }
  next();
});

tourSchema.index({ category_id: 1 });
tourSchema.index({ category: 1, region: 1 });
tourSchema.index({ sale_price: 1 });
tourSchema.index({ status: 1 });
tourSchema.index({ is_flash_sale: 1 });
tourSchema.index({ deleted_at: 1 });
tourSchema.index({ title: 'text', destination_location: 'text' });

const Tour = mongoose.models.Tour || mongoose.model('Tour', tourSchema);

module.exports = Tour;
