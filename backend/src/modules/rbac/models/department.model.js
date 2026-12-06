const mongoose = require('mongoose');

const presetSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Tên gói quyền là bắt buộc'],
      trim: true,
      maxlength: [100, 'Tên gói quyền không được vượt quá 100 ký tự'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [255, 'Mô tả gói quyền không được vượt quá 255 ký tự'],
    },
    permissions: [
      {
        type: String,
        trim: true,
      },
    ],
  },
  { _id: true }
);

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Tên phòng ban là bắt buộc'],
      trim: true,
      maxlength: [100, 'Tên phòng ban không được vượt quá 100 ký tự'],
    },
    code: {
      type: String,
      required: [true, 'Mã phòng ban là bắt buộc'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^[a-z0-9_]+$/, 'Mã phòng ban chỉ chứa chữ thường, số và dấu gạch dưới'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [500, 'Mô tả không được vượt quá 500 ký tự'],
    },
    is_active: {
      type: Boolean,
      default: true,
    },
    head_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    allowed_permissions: [
      {
        type: String,
        trim: true,
      },
    ],
    head_permissions: [
      {
        type: String,
        trim: true,
      },
    ],
    presets: {
      type: [presetSchema],
      default: [],
    },
    version: {
      type: Number,
      default: 1,
    },
    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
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

departmentSchema.index({ head_id: 1 });
departmentSchema.index({ is_active: 1 });
departmentSchema.index({ deleted_at: 1 });

const Department = mongoose.models.Department || mongoose.model('Department', departmentSchema);

module.exports = Department;
