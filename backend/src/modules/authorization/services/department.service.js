const Department = require('../models/department.model');
const Role = require('../models/role.model');
const User = require('../../user/user.model');
const auditLogService = require('../../audit/auditLog.service');
const {
  ALL_PERMISSIONS,
  ADMIN_ONLY_PERMISSIONS,
  PERMISSION_META,
  PERMISSION_LEVELS,
  MANDATORY_DEPT_PERMISSIONS,
} = require('../constants/permissionCodes');
const { AUTH_ERROR_CODES, createAuthError } = require('../constants/errorCodes');

function assertValidCeiling(permissions) {
  if (!Array.isArray(permissions)) {
    throw createAuthError(400, 'VALIDATION_ERROR', 'Danh sách trần quyền phải là mảng');
  }
  const invalid = permissions.filter((p) => !ALL_PERMISSIONS.includes(p));
  if (invalid.length > 0) {
    throw createAuthError(400, 'VALIDATION_ERROR', `Danh sách chứa mã quyền không hợp lệ: ${invalid.join(', ')}`);
  }
  const adminOnly = permissions.filter((p) => ADMIN_ONLY_PERMISSIONS.includes(p));
  if (adminOnly.length > 0) {
    throw createAuthError(
      403,
      AUTH_ERROR_CODES.GRANT_NOT_DELEGABLE,
      `Không được đưa quyền mức ADMIN_ONLY vào trần phòng ban: ${adminOnly.join(', ')}`,
      { forbidden: adminOnly }
    );
  }
  // Luôn đảm bảo staff.view và staff.grant nằm trong trần phòng (FR-DP-05)
  return Array.from(new Set([...permissions, ...MANDATORY_DEPT_PERMISSIONS]));
}

function assertValidVersion(entity, expectedVersion) {
  if (expectedVersion !== undefined && expectedVersion !== null) {
    const num = Number(expectedVersion);
    if (!Number.isNaN(num) && num !== entity.version) {
      throw createAuthError(
        409,
        AUTH_ERROR_CODES.VERSION_CONFLICT,
        'Dữ liệu đã bị người khác thay đổi, vui lòng tải lại trước khi lưu.',
        { current_version: entity.version }
      );
    }
  }
}

class DepartmentService {
  /**
   * Danh sách phòng ban kèm số thành viên, Trưởng phòng và số quyền trong trần (FR-DP-08)
   */
  async listDepartments({ search = '', is_active, page = 1, limit = 20 } = {}) {
    const filter = { deleted_at: null };
    if (is_active !== undefined && is_active !== '') {
      filter.is_active = is_active === true || is_active === 'true';
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { code: regex }, { description: regex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [departments, total, memberCounts] = await Promise.all([
      Department.find(filter)
        .populate('head_id', 'full_name email phone status')
        .sort({ created_at: 1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Department.countDocuments(filter),
      User.aggregate([
        { $match: { deleted_at: null, department_id: { $ne: null } } },
        { $group: { _id: '$department_id', count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = {};
    memberCounts.forEach((m) => {
      if (m._id) countMap[m._id.toString()] = m.count;
    });

    const items = departments.map((dept) => ({
      ...dept,
      member_count: countMap[dept._id.toString()] || 0,
      allowed_permissions_count: (dept.allowed_permissions || []).length,
      head_permissions_count: (dept.head_permissions || []).length,
    }));

    return {
      items,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        total_pages: Math.ceil(total / limitNum),
      },
    };
  }

  /**
   * Chi tiết phòng ban kèm danh sách thành viên (FR-DP-09)
   */
  async getDepartmentById(id) {
    const dept = await Department.findOne({ _id: id, deleted_at: null })
      .populate('head_id', 'full_name email phone status position')
      .lean();

    if (!dept) {
      throw createAuthError(404, 'NOT_FOUND', 'Phòng ban không tồn tại');
    }

    const members = await User.find({ department_id: dept._id, deleted_at: null })
      .populate('role_id', 'code name')
      .select('-password_hash')
      .sort({ position: 1, joined_department_at: -1 })
      .lean();

    return {
      ...dept,
      member_count: members.length,
      members,
    };
  }

  /**
   * Tạo phòng ban mới (FR-DP-01)
   */
  async createDepartment({
    actor,
    name,
    code,
    description = '',
    allowed_permissions = [],
    head_permissions = null,
    ip = '',
    userAgent = '',
  }) {
    const normalizedCode = code.trim().toLowerCase();
    const existing = await Department.findOne({ code: normalizedCode });
    if (existing) {
      throw createAuthError(409, 'DEPARTMENT_CODE_EXISTS', `Mã phòng ban '${normalizedCode}' đã tồn tại`);
    }

    const validCeiling = assertValidCeiling(allowed_permissions);
    let validHeadPerms = [...validCeiling];
    if (Array.isArray(head_permissions)) {
      const ceilingSet = new Set(validCeiling);
      const outside = head_permissions.filter((p) => !ceilingSet.has(p));
      if (outside.length > 0) {
        throw createAuthError(
          400,
          AUTH_ERROR_CODES.GRANT_OUT_OF_CEILING,
          `Quyền nền Trưởng phòng phải là tập con của trần quyền: ${outside.join(', ')}`
        );
      }
      validHeadPerms = Array.from(new Set(head_permissions));
    }

    const dept = await Department.create({
      name: name.trim(),
      code: normalizedCode,
      description: description.trim(),
      is_active: true,
      head_id: null,
      allowed_permissions: validCeiling,
      head_permissions: validHeadPerms,
      presets: [],
      version: 1,
      created_by: actor._id,
    });

    await auditLogService.log({
      actor_user_id: actor._id,
      department_id: dept._id,
      action: 'CREATE_DEPARTMENT',
      resource: 'Department',
      old_value: null,
      new_value: { name: dept.name, code: dept.code, allowed_permissions: dept.allowed_permissions },
      reason: 'Tạo phòng ban mới',
      ip_address: ip,
      user_agent: userAgent,
    });

    return dept;
  }

  /**
   * Cập nhật thông tin cơ bản phòng ban (FR-DP-02)
   */
  async updateDepartment({ actor, id, name, description, code, version, ip = '', userAgent = '' }) {
    const dept = await Department.findOne({ _id: id, deleted_at: null });
    if (!dept) {
      throw createAuthError(404, 'NOT_FOUND', 'Phòng ban không tồn tại');
    }

    assertValidVersion(dept, version);

    const oldValue = { name: dept.name, code: dept.code, description: dept.description };

    if (code !== undefined && code.trim().toLowerCase() !== dept.code) {
      const memberCount = await User.countDocuments({ department_id: dept._id, deleted_at: null });
      if (memberCount > 0) {
        throw createAuthError(
          400,
          'DEPARTMENT_HAS_MEMBERS',
          'Không thể đổi mã phòng ban khi phòng đã có thành viên'
        );
      }
      const nextCode = code.trim().toLowerCase();
      const dup = await Department.findOne({ code: nextCode, _id: { $ne: dept._id } });
      if (dup) {
        throw createAuthError(409, 'DEPARTMENT_CODE_EXISTS', `Mã phòng ban '${nextCode}' đã tồn tại`);
      }
      dept.code = nextCode;
    }

    if (name !== undefined) dept.name = name.trim();
    if (description !== undefined) dept.description = description.trim();
    dept.version = (dept.version || 1) + 1;

    await dept.save();

    await auditLogService.log({
      actor_user_id: actor._id,
      department_id: dept._id,
      action: 'UPDATE_DEPARTMENT',
      resource: 'Department',
      old_value: oldValue,
      new_value: { name: dept.name, code: dept.code, description: dept.description },
      reason: 'Cập nhật thông tin phòng ban',
      ip_address: ip,
      user_agent: userAgent,
    });

    return dept;
  }

  /**
   * Kích hoạt hoặc vô hiệu hóa phòng ban (FR-DP-03, BR-07)
   */
  async changeDepartmentStatus({ actor, id, is_active, reason = '', version, ip = '', userAgent = '' }) {
    const dept = await Department.findOne({ _id: id, deleted_at: null });
    if (!dept) {
      throw createAuthError(404, 'NOT_FOUND', 'Phòng ban không tồn tại');
    }

    assertValidVersion(dept, version);

    const oldActive = dept.is_active;
    dept.is_active = Boolean(is_active);
    dept.version = (dept.version || 1) + 1;
    await dept.save();

    await auditLogService.log({
      actor_user_id: actor._id,
      department_id: dept._id,
      action: 'UPDATE_DEPARTMENT',
      resource: 'Department',
      old_value: { is_active: oldActive },
      new_value: { is_active: dept.is_active },
      reason: reason || (dept.is_active ? 'Kích hoạt lại phòng ban' : 'Vô hiệu hóa phòng ban'),
      ip_address: ip,
      user_agent: userAgent,
    });

    return dept;
  }

  /**
   * Xóa mềm phòng ban (chỉ cho phép khi không còn thành viên — FR-DP-04)
   */
  async softDeleteDepartment({ actor, id, ip = '', userAgent = '' }) {
    const dept = await Department.findOne({ _id: id, deleted_at: null });
    if (!dept) {
      throw createAuthError(404, 'NOT_FOUND', 'Phòng ban không tồn tại');
    }

    const memberCount = await User.countDocuments({ department_id: dept._id, deleted_at: null });
    if (memberCount > 0) {
      throw createAuthError(
        400,
        'DEPARTMENT_HAS_MEMBERS',
        `Không thể xóa phòng ban vì vẫn còn ${memberCount} thành viên trực thuộc`
      );
    }

    dept.is_active = false;
    dept.deleted_at = new Date();
    dept.version = (dept.version || 1) + 1;
    await dept.save();

    await auditLogService.log({
      actor_user_id: actor._id,
      department_id: dept._id,
      action: 'UPDATE_DEPARTMENT',
      resource: 'Department',
      old_value: { deleted_at: null },
      new_value: { deleted_at: dept.deleted_at },
      reason: 'Xóa mềm phòng ban',
      ip_address: ip,
      user_agent: userAgent,
    });

    return { message: 'Đã xóa mềm phòng ban thành công' };
  }

  /**
   * Cập nhật trần quyền & quyền nền Trưởng phòng (FR-DP-05, FR-DP-06, BR-05, BR-10)
   */
  async updateDepartmentPermissions({
    actor,
    id,
    allowed_permissions,
    head_permissions,
    version,
    reason = '',
    ip = '',
    userAgent = '',
  }) {
    const dept = await Department.findOne({ _id: id, deleted_at: null });
    if (!dept) {
      throw createAuthError(404, 'NOT_FOUND', 'Phòng ban không tồn tại');
    }

    assertValidVersion(dept, version);

    const oldCeiling = [...(dept.allowed_permissions || [])];
    const oldHead = [...(dept.head_permissions || [])];

    const nextCeiling =
      allowed_permissions !== undefined ? assertValidCeiling(allowed_permissions) : oldCeiling;
    const ceilingSet = new Set(nextCeiling);

    let nextHead;
    if (head_permissions !== undefined) {
      const outside = head_permissions.filter((p) => !ceilingSet.has(p));
      if (outside.length > 0) {
        throw createAuthError(
          400,
          AUTH_ERROR_CODES.GRANT_OUT_OF_CEILING,
          `Quyền nền Trưởng phòng phải nằm trong trần quyền phòng: ${outside.join(', ')}`
        );
      }
      nextHead = Array.from(new Set(head_permissions));
    } else {
      // Nếu chỉ cập nhật trần: tự đồng bộ quyền nền (thêm quyền mới bật, lọc bỏ quyền đã thu hẹp)
      const addedToCeiling = nextCeiling.filter((p) => !oldCeiling.includes(p));
      nextHead = Array.from(new Set([...oldHead.filter((p) => ceilingSet.has(p)), ...addedToCeiling]));
    }

    const addedPermissions = nextCeiling.filter((p) => !oldCeiling.includes(p));
    const removedPermissions = oldCeiling.filter((p) => !nextCeiling.includes(p));

    dept.allowed_permissions = nextCeiling;
    dept.head_permissions = nextHead;
    dept.version = (dept.version || 1) + 1;
    await dept.save();

    await auditLogService.log({
      actor_user_id: actor._id,
      department_id: dept._id,
      action: 'UPDATE_DEPARTMENT_PERMISSIONS',
      resource: 'Department',
      old_value: { allowed_permissions: oldCeiling, head_permissions: oldHead },
      new_value: { allowed_permissions: nextCeiling, head_permissions: nextHead },
      metadata: {
        added_permissions: addedPermissions,
        removed_permissions: removedPermissions,
      },
      reason: reason || 'Cập nhật trần quyền và quyền nền Trưởng phòng',
      ip_address: ip,
      user_agent: userAgent,
    });

    return dept;
  }

  /**
   * Cập nhật gói quyền gợi ý của phòng (FR-DP-07)
   * Chỉ chấp nhận mã quyền DELEGABLE và nằm trong trần phòng
   */
  async updateDepartmentPresets({ actor, id, presets = [], version, ip = '', userAgent = '' }) {
    const dept = await Department.findOne({ _id: id, deleted_at: null });
    if (!dept) {
      throw createAuthError(404, 'NOT_FOUND', 'Phòng ban không tồn tại');
    }

    assertValidVersion(dept, version);

    const ceilingSet = new Set(dept.allowed_permissions || []);
    const validatedPresets = [];

    for (const preset of presets) {
      if (!preset.name || !preset.name.trim()) {
        throw createAuthError(400, 'VALIDATION_ERROR', 'Tên gói quyền là bắt buộc');
      }
      const perms = Array.isArray(preset.permissions) ? Array.from(new Set(preset.permissions)) : [];
      for (const p of perms) {
        if (!ALL_PERMISSIONS.includes(p)) {
          throw createAuthError(400, 'VALIDATION_ERROR', `Mã quyền không hợp lệ trong gói '${preset.name}': ${p}`);
        }
        if (PERMISSION_META[p]?.level !== PERMISSION_LEVELS.DELEGABLE) {
          throw createAuthError(
            403,
            AUTH_ERROR_CODES.GRANT_NOT_DELEGABLE,
            `Gói quyền '${preset.name}' chỉ được chứa quyền mức DELEGABLE (vi phạm: ${p})`
          );
        }
        if (!ceilingSet.has(p)) {
          throw createAuthError(
            403,
            AUTH_ERROR_CODES.GRANT_OUT_OF_CEILING,
            `Mã quyền '${p}' trong gói '${preset.name}' nằm ngoài trần quyền của phòng`
          );
        }
      }
      validatedPresets.push({
        name: preset.name.trim(),
        description: (preset.description || '').trim(),
        permissions: perms,
      });
    }

    const oldPresets = dept.presets;
    dept.presets = validatedPresets;
    dept.version = (dept.version || 1) + 1;
    await dept.save();

    await auditLogService.log({
      actor_user_id: actor._id,
      department_id: dept._id,
      action: 'UPDATE_DEPARTMENT',
      resource: 'Department',
      old_value: { presets: oldPresets },
      new_value: { presets: dept.presets },
      reason: 'Cập nhật gói quyền gợi ý của phòng ban',
      ip_address: ip,
      user_agent: userAgent,
    });

    return dept;
  }

  /**
   * Chỉ định hoặc thay đổi Trưởng phòng (FR-ST-05, BR-06, BR-08)
   * Trưởng phòng cũ tự động hạ về MEMBER và bị xóa toàn bộ ngoại lệ cũ.
   */
  async setDepartmentHead({ actor, id, userId, reason = '', version, ip = '', userAgent = '' }) {
    const dept = await Department.findOne({ _id: id, deleted_at: null });
    if (!dept) {
      throw createAuthError(404, 'NOT_FOUND', 'Phòng ban không tồn tại');
    }

    assertValidVersion(dept, version);

    const oldHeadId = dept.head_id ? dept.head_id.toString() : null;

    // Gỡ Trưởng phòng hiện tại nếu userId === null
    if (!userId) {
      if (oldHeadId) {
        const oldHead = await User.findById(oldHeadId);
        if (oldHead) {
          oldHead.position = 'MEMBER';
          oldHead.permission_overrides = [];
          oldHead.version = (oldHead.version || 1) + 1;
          await oldHead.save();
        }
      }
      dept.head_id = null;
      dept.version = (dept.version || 1) + 1;
      await dept.save();

      await auditLogService.log({
        actor_user_id: actor._id,
        target_user_id: oldHeadId || null,
        department_id: dept._id,
        action: 'SET_DEPARTMENT_HEAD',
        resource: 'Department',
        old_value: { head_id: oldHeadId },
        new_value: { head_id: null },
        reason: reason || 'Gỡ chức vụ Trưởng phòng',
        ip_address: ip,
        user_agent: userAgent,
      });

      return dept;
    }

    // Không cho tự chỉ định chính mình (BR-09)
    if (actor._id.toString() === userId.toString()) {
      throw createAuthError(403, AUTH_ERROR_CODES.GRANT_SELF, 'Bạn không thể tự chỉ định chức vụ cho chính mình');
    }

    const target = await User.findOne({ _id: userId, deleted_at: null }).populate('role_id');
    if (!target) {
      throw createAuthError(404, 'NOT_FOUND', 'Người dùng không tồn tại');
    }
    if (target.status !== 'ACTIVE') {
      throw createAuthError(400, 'USER_INACTIVE', 'Chỉ có thể chỉ định tài khoản đang hoạt động làm Trưởng phòng');
    }
    if (target.role_id?.code === 'admin') {
      throw createAuthError(400, 'INVALID_TARGET', 'Quản trị viên (Admin) không thuộc phòng ban nào');
    }

    // Hạ chức Trưởng phòng cũ (nếu khác target) và xóa sạch ngoại lệ của TP cũ (BR-06)
    if (oldHeadId && oldHeadId !== target._id.toString()) {
      const oldHead = await User.findById(oldHeadId);
      if (oldHead) {
        oldHead.position = 'MEMBER';
        oldHead.permission_overrides = [];
        oldHead.version = (oldHead.version || 1) + 1;
        await oldHead.save();
      }
    }

    // Nếu target đang là Trưởng phòng của một phòng ban khác, gỡ head_id ở phòng đó
    if (target.department_id && target.department_id.toString() !== dept._id.toString()) {
      await Department.updateMany(
        { head_id: target._id, _id: { $ne: dept._id } },
        { $set: { head_id: null }, $inc: { version: 1 } }
      );
    }

    const staffRole = await Role.findOne({ code: 'staff' });
    const movingDepartment =
      !target.department_id || target.department_id.toString() !== dept._id.toString();

    if (staffRole) {
      target.role_id = staffRole._id;
    }
    target.roles = ['STAFF'];
    target.department_id = dept._id;
    target.position = 'HEAD';
    if (movingDepartment) {
      target.joined_department_at = new Date();
      target.permission_overrides = [];
    }
    target.version = (target.version || 1) + 1;
    await target.save();

    dept.head_id = target._id;
    dept.version = (dept.version || 1) + 1;
    await dept.save();

    await auditLogService.log({
      actor_user_id: actor._id,
      target_user_id: target._id,
      department_id: dept._id,
      action: 'SET_DEPARTMENT_HEAD',
      resource: 'Department',
      old_value: { head_id: oldHeadId },
      new_value: { head_id: target._id.toString() },
      reason: reason || `Chỉ định ${target.full_name} làm Trưởng phòng ${dept.name}`,
      ip_address: ip,
      user_agent: userAgent,
    });

    return await this.getDepartmentById(dept._id);
  }
}

module.exports = new DepartmentService();
