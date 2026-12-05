const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    full_name: {
      type: String,
      required: [true, 'Họ và tên là bắt buộc'],
      trim: true,
      maxlength: [100, 'Họ và tên không được vượt quá 100 ký tự'],
    },
    email: {
      type: String,
      required: [true, 'Email là bắt buộc'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Email không hợp lệ'],
    },
    phone: {
      type: String,
      required: [true, 'Số điện thoại là bắt buộc'],
      trim: true,
      match: [/^(0[3|5|7|8|9])+([0-9]{8})\b/, 'Số điện thoại không hợp lệ (VD: 0912345678)'],
    },
    password_hash: {
      type: String,
      required: [true, 'Mật khẩu là bắt buộc'],
    },
    avatar_url: {
      type: String,
      default: null,
    },
    avatar_public_id: {
      type: String,
      default: null,
    },
    date_of_birth: {
      type: Date,
      default: null,
    },
    address: {
      type: String,
      default: '',
    },
    gender: {
      type: String,
      enum: ['MALE', 'FEMALE', 'OTHER'],
      default: null,
    },
    id_number: {
      type: String,
      default: null,
      trim: true,
      maxlength: [20, 'Số CCCD/Hộ chiếu không được vượt quá 20 ký tự'],
    },
    status: {
      type: String,
      enum: ['PENDING_VERIFICATION', 'ACTIVE', 'INACTIVE', 'LOCKED'],
      default: 'PENDING_VERIFICATION',
    },
    roles: {
      type: [String],
      default: ['CUSTOMER'],
    },
    role_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Role',
      default: null,
    },
    department_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    position: {
      type: String,
      enum: ['HEAD', 'MEMBER', null],
      default: null,
    },
    joined_department_at: {
      type: Date,
      default: null,
    },
    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    must_change_password: {
      type: Boolean,
      default: false,
    },
    version: {
      type: Number,
      default: 1,
    },
    is_tour_guide: {
      type: Boolean,
      default: false,
    },
    guide_profile: {
      license_number: {
        type: String,
        default: '',
        trim: true,
      },
      languages: {
        type: [String],
        default: [],
      },
      specialties: {
        type: [String],
        default: [],
      },
      is_available: {
        type: Boolean,
        default: true,
      },
    },
    permission_overrides: [
      {
        permission: {
          type: String,
          required: true,
          trim: true,
        },
        effect: {
          type: String,
          enum: ['ALLOW', 'DENY'],
          required: true,
        },
        granted_by: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          default: null,
        },
        granted_at: {
          type: Date,
          default: Date.now,
        },
        reason: {
          type: String,
          default: '',
          trim: true,
        },
        expires_at: {
          type: Date,
          default: null,
        },
        locked_by_admin: {
          type: Boolean,
          default: false,
        },
      },
    ],
    deleted_at: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

userSchema.index({ phone: 1 });
userSchema.index({ role_id: 1 });
userSchema.index({ department_id: 1 });
userSchema.index({ position: 1 });
userSchema.index({ is_tour_guide: 1 });
userSchema.index({ status: 1 });
userSchema.index({ deleted_at: 1 });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password_hash')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password_hash = await bcrypt.hash(this.password_hash, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password_hash);
};

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password_hash;
  return obj;
};

const User = mongoose.models.User || mongoose.model('User', userSchema);

module.exports = User;
