const Department = require('../models/department.model');
const auditLogService = require('../../audit/services/auditLog.service');
const {
  ALL_PERMISSIONS,
  ADMIN_ONLY_PERMISSIONS,
  PERMISSION_META,
  PERMISSION_LEVELS,
  MANDATORY_DEPT_PERMISSIONS,
} = require('../../../common/constants/permission-keys');
const { AUTH_ERROR_CODES, createAuthError } = require('../../../common/constants/error-codes');

/**
 * Kiểm tra & chuẩn hóa danh sách trần quyền phòng ban (FR-DP-05)
 * - Chặn mã quyền không hợp lệ và mã quyền mức ADMIN_ONLY
 * - Tự động bổ sung 2 quyền bắt buộc (staff.view, staff.grant)
 */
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

/**
 * Kiểm tra Optimistic Locking version trên phòng ban
 */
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

/**
 * Kiểm tra & chuẩn hóa quyền nền Trưởng phòng (phải là tập con của trần quyền phòng)
 */
function resolveHeadPermissions(validCeiling, headPermissions, fallbackCeiling = null) {
  const ceilingSet = new Set(validCeiling);
  if (Array.isArray(headPermissions)) {
    const outside = headPermissions.filter((p) => !ceilingSet.has(p));
    if (outside.length > 0) {
      throw createAuthError(
        400,
        AUTH_ERROR_CODES.GRANT_OUT_OF_CEILING,
        `Quyền nền Trưởng phòng phải nằm trong trần quyền phòng: ${outside.join(', ')}`
      );
    }
    return Array.from(new Set(headPermissions));
  }
  return Array.isArray(fallbackCeiling) ? [...fallbackCeiling] : [...validCeiling];
}

class DepartmentCeilingService {
  assertValidCeiling(permissions) {
    return assertValidCeiling(permissions);
  }

  assertValidVersion(entity, expectedVersion) {
    return assertValidVersion(entity, expectedVersion);
  }

  resolveHeadPermissions(validCeiling, headPermissions, fallbackCeiling) {
    return resolveHeadPermissions(validCeiling, headPermissions, fallbackCeiling);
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
      nextHead = resolveHeadPermissions(nextCeiling, head_permissions);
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
}

module.exports = new DepartmentCeilingService();
