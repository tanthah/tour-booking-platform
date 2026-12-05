const User = require('../models/user.model');

/**
 * Service cung cấp hàm đọc User an toàn (loại bỏ password_hash theo mặc định) cho các module khác.
 */
class UserQueryService {
  async findById(userId, { includePassword = false, populateAuth = false } = {}) {
    let query = User.findOne({ _id: userId, deleted_at: null });
    if (populateAuth) {
      query = query
        .populate('role_id')
        .populate({
          path: 'department_id',
          populate: { path: 'head_id', select: 'full_name email phone' },
        });
    }
    if (!includePassword) {
      query = query.select('-password_hash');
    }
    return query;
  }

  async findByEmail(email, { includePassword = false, populateAuth = false } = {}) {
    if (!email) return null;
    let query = User.findOne({ email: String(email).trim().toLowerCase(), deleted_at: null });
    if (populateAuth) {
      query = query
        .populate('role_id')
        .populate({
          path: 'department_id',
          populate: { path: 'head_id', select: 'full_name email phone' },
        });
    }
    if (!includePassword) {
      query = query.select('-password_hash');
    }
    return query;
  }

  async findActiveByIds(userIds = [], selectFields = 'full_name email phone avatar_url status') {
    if (!Array.isArray(userIds) || userIds.length === 0) return [];
    return User.find({
      _id: { $in: userIds },
      deleted_at: null,
      status: 'ACTIVE',
    })
      .select(selectFields)
      .lean();
  }
}

module.exports = new UserQueryService();
