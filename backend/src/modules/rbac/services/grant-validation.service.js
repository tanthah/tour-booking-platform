const permissionService = require('./permission.service');
const {
  ALL_PERMISSIONS,
  PERMISSION_META,
  PERMISSION_LEVELS,
  PERMISSIONS,
} = require('../../../common/constants/permission-keys');
const { AUTH_ERROR_CODES, createAuthError } = require('../../../common/constants/error-codes');

const MAX_EXPIRY_DAYS = 365;

function validateReason(reason) {
  if (!reason || typeof reason !== 'string' || reason.trim().length < 10) {
    throw createAuthError(400, 'VALIDATION_ERROR', 'Lý do thay đổi quyền là bắt buộc và tối thiểu 10 ký tự (BR-12)');
  }
  return reason.trim();
}

function validateExpiresAt(expiresAt) {
  if (expiresAt === undefined || expiresAt === null || expiresAt === '') {
    return null;
  }
  const date = new Date(expiresAt);
  if (Number.isNaN(date.getTime())) {
    throw createAuthError(400, 'VALIDATION_ERROR', 'Thời hạn hiệu lực (expires_at) không hợp lệ');
  }
  const now = Date.now();
  if (date.getTime() <= now) {
    throw createAuthError(400, 'VALIDATION_ERROR', 'Thời hạn hiệu lực phải nằm trong tương lai (BR-12)');
  }
  const maxMs = MAX_EXPIRY_DAYS * 24 * 60 * 60 * 1000;
  if (date.getTime() - now > maxMs) {
    throw createAuthError(
      400,
      'VALIDATION_ERROR',
      `Thời hạn hiệu lực không được vượt quá ${MAX_EXPIRY_DAYS} ngày (BR-12)`
    );
  }
  return date;
}

function assertVersion(user, expectedVersion) {
  if (expectedVersion !== undefined && expectedVersion !== null) {
    const num = Number(expectedVersion);
    if (!Number.isNaN(num) && num !== (user.version || 1)) {
      throw createAuthError(
        409,
        AUTH_ERROR_CODES.VERSION_CONFLICT,
        'Quyền của nhân viên này đã bị người khác cập nhật, vui lòng tải lại trước khi lưu.',
        { current_version: user.version || 1 }
      );
    }
  }
}

class GrantValidationService {
  validateReason(reason) {
    return validateReason(reason);
  }

  validateExpiresAt(expiresAt) {
    return validateExpiresAt(expiresAt);
  }

  assertVersion(user, expectedVersion) {
    return assertVersion(user, expectedVersion);
  }

  assertDependencies(perm, targetEffective, batchPerms = []) {
    const requires = PERMISSION_META[perm]?.requires || [];
    const missing = requires.filter(
      (reqPerm) => !targetEffective.includes(reqPerm) && !batchPerms.includes(reqPerm)
    );
    if (missing.length > 0) {
      throw createAuthError(
        422,
        AUTH_ERROR_CODES.MISSING_DEPENDENCY,
        `Quyền '${perm}' yêu cầu phải có kèm: ${missing.join(', ')}`,
        { permission: perm, missing }
      );
    }
  }

  /**
   * Kiểm tra toàn bộ điều kiện cấp 1 mã quyền theo BR-01, BR-02, BR-10, Mục 4.4 & Phụ lục B
   */
  async assertCanGrant(actor, target, perm, { batchPerms = [], effect = 'ALLOW' } = {}) {
    if (!actor || !target) {
      throw createAuthError(400, 'VALIDATION_ERROR', 'Thiếu thông tin người cấp hoặc người nhận');
    }

    // 1. Không tự cấp/sửa quyền cho chính mình (BR-09)
    if (actor._id.toString() === target._id.toString()) {
      throw createAuthError(403, AUTH_ERROR_CODES.GRANT_SELF, 'Bạn không thể tự cấp hoặc sửa quyền của chính mình');
    }

    // Kiểm tra mã quyền hợp lệ
    if (!ALL_PERMISSIONS.includes(perm)) {
      throw createAuthError(400, 'VALIDATION_ERROR', `Mã quyền không hợp lệ: ${perm}`);
    }

    const targetRole = await permissionService.getPopulatedRole(target);
    if (targetRole?.code === 'admin') {
      throw createAuthError(
        403,
        AUTH_ERROR_CODES.GRANT_TARGET_NOT_MEMBER,
        'Không thể thay đổi ngoại lệ quyền trên tài khoản Quản trị viên (Admin)'
      );
    }

    const targetDept = await permissionService.getPopulatedDepartment(target);
    if (!targetDept || targetDept.deleted_at) {
      throw createAuthError(400, 'NO_DEPARTMENT', 'Nhân viên chưa được gán vào phòng ban nào');
    }
    if (!targetDept.is_active) {
      throw createAuthError(403, AUTH_ERROR_CODES.DEPARTMENT_INACTIVE, 'Phòng ban của nhân viên đang bị vô hiệu hóa');
    }

    const isAdminActor = await permissionService.isAdmin(actor);
    const targetEffective = await permissionService.getEffectivePermissions(target);

    // 2. Luồng Admin (BR-02): quyền phải nằm trong trần phòng của nhân viên
    if (isAdminActor) {
      if (!(targetDept.allowed_permissions || []).includes(perm)) {
        throw createAuthError(
          403,
          AUTH_ERROR_CODES.GRANT_OUT_OF_CEILING,
          `Quyền '${perm}' nằm ngoài trần quyền của phòng ${targetDept.name}. Hãy nới trần phòng trước.`,
          { permission: perm }
        );
      }
      if (effect === 'ALLOW') {
        this.assertDependencies(perm, targetEffective, batchPerms);
      }
      return true;
    }

    // 3. Luồng Trưởng phòng (BR-01)
    const actorEffective = await permissionService.getEffectivePermissions(actor);
    if (actor.position !== 'HEAD' || !actorEffective.includes(PERMISSIONS.STAFF_GRANT)) {
      throw createAuthError(
        403,
        AUTH_ERROR_CODES.PERMISSION_DENIED,
        'Chỉ Trưởng phòng có quyền staff.grant mới được ủy quyền cho nhân viên',
        { required: [PERMISSIONS.STAFF_GRANT] }
      );
    }

    const actorDept = await permissionService.getPopulatedDepartment(actor);
    if (!actorDept || !actorDept.is_active || actorDept.deleted_at) {
      throw createAuthError(403, AUTH_ERROR_CODES.DEPARTMENT_INACTIVE, 'Phòng ban của bạn đang bị vô hiệu hóa');
    }

    if (actorDept._id.toString() !== targetDept._id.toString()) {
      throw createAuthError(
        403,
        AUTH_ERROR_CODES.GRANT_CROSS_DEPARTMENT,
        'Trưởng phòng chỉ được cấp quyền cho nhân viên thuộc cùng phòng ban'
      );
    }

    if (target.position !== 'MEMBER') {
      throw createAuthError(
        403,
        AUTH_ERROR_CODES.GRANT_TARGET_NOT_MEMBER,
        'Trưởng phòng chỉ được cấp quyền cho Nhân viên (MEMBER), không áp dụng cho Trưởng phòng hoặc Admin'
      );
    }

    if (PERMISSION_META[perm]?.level !== PERMISSION_LEVELS.DELEGABLE) {
      throw createAuthError(
        403,
        AUTH_ERROR_CODES.GRANT_NOT_DELEGABLE,
        `Quyền '${perm}' thuộc mức ${PERMISSION_META[perm]?.level} và không thể ủy quyền cho nhân viên`,
        { permission: perm }
      );
    }

    if (!(actorDept.allowed_permissions || []).includes(perm)) {
      throw createAuthError(
        403,
        AUTH_ERROR_CODES.GRANT_OUT_OF_CEILING,
        `Quyền '${perm}' nằm ngoài trần quyền của phòng ${actorDept.name}`,
        { permission: perm }
      );
    }

    if (!actorEffective.includes(perm)) {
      throw createAuthError(
        403,
        AUTH_ERROR_CODES.GRANT_NOT_HELD,
        `Bạn không sở hữu quyền '${perm}' nên không thể ủy quyền cho người khác`,
        { permission: perm }
      );
    }

    if (effect === 'ALLOW') {
      this.assertDependencies(perm, targetEffective, batchPerms);
    }

    return true;
  }

  /**
   * Kiểm tra quyền và phạm vi phòng ban của Trưởng phòng trước khi thao tác trên thành viên
   */
  async assertHeadScopeForMember(actor, target) {
    if (actor._id.toString() === target._id.toString()) {
      throw createAuthError(403, AUTH_ERROR_CODES.GRANT_SELF, 'Bạn không thể tự sửa quyền của chính mình');
    }

    const actorEffective = await permissionService.getEffectivePermissions(actor);
    if (actor.position !== 'HEAD' || !actorEffective.includes(PERMISSIONS.STAFF_GRANT)) {
      throw createAuthError(403, AUTH_ERROR_CODES.PERMISSION_DENIED, 'Bạn không có quyền cấp quyền cho nhân viên', {
        required: [PERMISSIONS.STAFF_GRANT],
      });
    }

    const actorDept = await permissionService.getPopulatedDepartment(actor);
    if (!actorDept || !actorDept.is_active || actorDept.deleted_at) {
      throw createAuthError(403, AUTH_ERROR_CODES.DEPARTMENT_INACTIVE, 'Phòng ban đang bị vô hiệu hóa');
    }

    if (target.role_id?.code === 'admin') {
      throw createAuthError(
        403,
        AUTH_ERROR_CODES.GRANT_TARGET_NOT_MEMBER,
        'Chỉ được thay đổi quyền của Nhân viên (MEMBER) trong phòng, không áp dụng cho Admin'
      );
    }

    const targetDeptId = target.department_id?._id?.toString() || target.department_id?.toString() || null;
    if (!targetDeptId || targetDeptId !== actorDept._id.toString()) {
      throw createAuthError(
        403,
        AUTH_ERROR_CODES.GRANT_CROSS_DEPARTMENT,
        'Không thể sửa quyền cho nhân viên thuộc phòng ban khác'
      );
    }

    if (target.position !== 'MEMBER') {
      throw createAuthError(
        403,
        AUTH_ERROR_CODES.GRANT_TARGET_NOT_MEMBER,
        'Chỉ được thay đổi quyền của Nhân viên (MEMBER) trong phòng'
      );
    }

    return actorDept;
  }

  /**
   * Kiểm tra khóa Admin cho danh sách grant/revoke của Trưởng phòng (BR-04, TC-11)
   */
  assertNoAdminLocks(existingOverrides, grantList, revokeList) {
    for (const perm of revokeList) {
      const locked = existingOverrides.find((o) => o.permission === perm && o.locked_by_admin === true);
      if (locked) {
        throw createAuthError(
          403,
          AUTH_ERROR_CODES.LOCKED_BY_ADMIN,
          `Quyền '${perm}' đã bị Admin khóa, Trưởng phòng không được gỡ bỏ`,
          { permission: perm }
        );
      }
    }

    for (const perm of grantList) {
      const lockedDeny = existingOverrides.find(
        (o) => o.permission === perm && o.effect === 'DENY' && o.locked_by_admin === true
      );
      if (lockedDeny) {
        throw createAuthError(
          403,
          AUTH_ERROR_CODES.LOCKED_BY_ADMIN,
          `Quyền '${perm}' đang bị Admin chặn khóa (DENY), Trưởng phòng không thể cấp lại`,
          { permission: perm }
        );
      }
    }
  }
}

module.exports = new GrantValidationService();
