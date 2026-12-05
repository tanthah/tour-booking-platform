const User = require('../../user/user.model');
const Department = require('../models/department.model');
const auditLogService = require('../../audit/auditLog.service');
const notificationService = require('../../notifications/services/notification.service');
const permissionService = require('./permission.service');
const {
  ALL_PERMISSIONS,
  PERMISSION_META,
  PERMISSION_LEVELS,
  PERMISSIONS,
} = require('../constants/permissionCodes');
const { AUTH_ERROR_CODES, createAuthError } = require('../constants/errorCodes');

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
    throw createAuthError(400, 'VALIDATION_ERROR', `Thời hạn hiệu lực không được vượt quá ${MAX_EXPIRY_DAYS} ngày (BR-12)`);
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

class GrantService {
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
        this._assertDependencies(perm, targetEffective, batchPerms);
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
      this._assertDependencies(perm, targetEffective, batchPerms);
    }

    return true;
  }

  _assertDependencies(perm, targetEffective, batchPerms = []) {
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
   * Admin cập nhật danh sách Permission Overrides của 1 nhân viên (FR-AD-01..06, BR-02, BR-04)
   */
  async setAdminOverrides({
    actor,
    targetId,
    overrides = [],
    reason,
    version,
    ip = '',
    userAgent = '',
  }) {
    const cleanReason = validateReason(reason);

    const target = await User.findOne({ _id: targetId, deleted_at: null })
      .populate('role_id')
      .populate('department_id');

    if (!target) {
      throw createAuthError(404, 'NOT_FOUND', 'Người dùng không tồn tại');
    }

    if (actor._id.toString() === target._id.toString()) {
      throw createAuthError(403, AUTH_ERROR_CODES.GRANT_SELF, 'Bạn không thể tự cấu hình quyền cho chính mình');
    }

    assertVersion(target, version);

    const allowBatch = overrides
      .filter((o) => o && o.effect === 'ALLOW')
      .map((o) => o.permission);

    const now = new Date();
    const normalizedOverrides = [];

    for (const item of overrides) {
      if (!item || !item.permission || !['ALLOW', 'DENY'].includes(item.effect)) {
        throw createAuthError(400, 'VALIDATION_ERROR', 'Cấu trúc ngoại lệ quyền không hợp lệ');
      }
      const exp = validateExpiresAt(item.expires_at);
      await this.assertCanGrant(actor, target, item.permission, {
        batchPerms: allowBatch,
        effect: item.effect,
      });

      normalizedOverrides.push({
        permission: item.permission,
        effect: item.effect,
        granted_by: actor._id,
        granted_at: now,
        reason: item.reason && item.reason.trim().length >= 3 ? item.reason.trim() : cleanReason,
        expires_at: exp,
        locked_by_admin: Boolean(item.locked_by_admin),
      });
    }

    const oldEffective = await permissionService.getEffectivePermissions(target);
    const oldOverrides = (target.permission_overrides || []).map((o) =>
      typeof o.toObject === 'function' ? o.toObject() : o
    );

    target.permission_overrides = normalizedOverrides;
    target.version = (target.version || 1) + 1;
    await target.save();

    const newEffective = await permissionService.getEffectivePermissions(target);
    const added = newEffective.filter((p) => !oldEffective.includes(p));
    const removed = oldEffective.filter((p) => !newEffective.includes(p));

    const action = removed.length > 0 && added.length === 0 ? 'REVOKE_PERMISSION' : 'GRANT_PERMISSION';

    await auditLogService.log({
      actor_user_id: actor._id,
      target_user_id: target._id,
      department_id: target.department_id?._id || target.department_id || null,
      action,
      resource: 'User',
      old_value: oldOverrides,
      new_value: normalizedOverrides,
      metadata: {
        added_permissions: added,
        removed_permissions: removed,
      },
      reason: cleanReason,
      ip_address: ip,
      user_agent: userAgent,
    });

    if (added.length > 0 || removed.length > 0) {
      await notificationService.sendAdminNotification({
        recipientId: target._id,
        eventType: 'ADMIN_PERMISSION_CHANGED',
        title: 'Quyền truy cập của bạn đã được cập nhật',
        body: `Quản trị viên đã cập nhật quyền cho bạn.${added.length ? ` Cấp thêm: ${added.join(', ')}.` : ''}${removed.length ? ` Thu hồi: ${removed.join(', ')}.` : ''} Lý do: ${cleanReason}`,
        link: '/admin',
        metadata: { added, removed },
      });
    }

    const breakdown = await permissionService.getPermissionBreakdown(target);
    return {
      version: target.version,
      ...breakdown,
    };
  }

  /**
   * Trưởng phòng cấp / thu hồi quyền cho nhân viên MEMBER cùng phòng (FR-HD-02, FR-HD-03, BR-01, BR-04)
   */
  async updateMemberPermissionsByHead({
    actor,
    targetId,
    grant = [],
    revoke = [],
    reason,
    expires_at = null,
    version,
    presetName = null,
    ip = '',
    userAgent = '',
  }) {
    const cleanReason = validateReason(reason);
    const expiryDate = validateExpiresAt(expires_at);

    const grantList = Array.from(new Set(Array.isArray(grant) ? grant : []));
    const revokeList = Array.from(new Set(Array.isArray(revoke) ? revoke : []));

    if (grantList.length === 0 && revokeList.length === 0) {
      throw createAuthError(400, 'VALIDATION_ERROR', 'Cần chọn ít nhất một quyền để cấp hoặc thu hồi');
    }

    const target = await User.findOne({ _id: targetId, deleted_at: null })
      .populate('role_id')
      .populate('department_id');

    if (!target) {
      throw createAuthError(404, 'NOT_FOUND', 'Nhân viên không tồn tại');
    }

    if (actor._id.toString() === target._id.toString()) {
      throw createAuthError(403, AUTH_ERROR_CODES.GRANT_SELF, 'Bạn không thể tự sửa quyền của chính mình');
    }

    // Kiểm tra quyền cơ bản của Trưởng phòng và phạm vi cùng phòng trước khi check từng mã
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

    assertVersion(target, version);

    const existingOverrides = target.permission_overrides || [];

    // Kiểm tra khóa Admin cho tất cả mã bị revoke (BR-04, TC-11)
    for (const perm of revokeList) {
      const locked = existingOverrides.find(
        (o) => o.permission === perm && o.locked_by_admin === true
      );
      if (locked) {
        throw createAuthError(
          403,
          AUTH_ERROR_CODES.LOCKED_BY_ADMIN,
          `Quyền '${perm}' đã bị Admin khóa, Trưởng phòng không được gỡ bỏ`,
          { permission: perm }
        );
      }
    }

    // Kiểm tra từng mã trong grantList (BR-01 + khóa Admin nếu có DENY bị khóa)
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
      await this.assertCanGrant(actor, target, perm, {
        batchPerms: grantList,
        effect: 'ALLOW',
      });
    }

    // Tính lại mảng overrides nguyên tử
    const oldEffective = await permissionService.getEffectivePermissions(target);
    const oldOverridesSnapshot = existingOverrides.map((o) =>
      typeof o.toObject === 'function' ? o.toObject() : o
    );

    const nextOverrides = existingOverrides.filter((o) => {
      if (revokeList.includes(o.permission)) return false;
      if (grantList.includes(o.permission) && !o.locked_by_admin) return false;
      return true;
    });

    const now = new Date();
    for (const perm of grantList) {
      nextOverrides.push({
        permission: perm,
        effect: 'ALLOW',
        granted_by: actor._id,
        granted_at: now,
        reason: cleanReason,
        expires_at: expiryDate,
        locked_by_admin: false,
      });
    }

    target.permission_overrides = nextOverrides;
    target.version = (target.version || 1) + 1;
    await target.save();

    const newEffective = await permissionService.getEffectivePermissions(target);
    const added = newEffective.filter((p) => !oldEffective.includes(p));
    const removed = oldEffective.filter((p) => !newEffective.includes(p));

    const action = revokeList.length > 0 && grantList.length === 0 ? 'DELEGATED_REVOKE' : 'DELEGATED_GRANT';

    await auditLogService.log({
      actor_user_id: actor._id,
      target_user_id: target._id,
      department_id: actorDept._id,
      action,
      resource: 'User',
      old_value: oldOverridesSnapshot,
      new_value: nextOverrides,
      metadata: {
        added_permissions: added,
        removed_permissions: removed,
        expires_at: expiryDate,
        preset_name: presetName,
      },
      reason: cleanReason,
      ip_address: ip,
      user_agent: userAgent,
    });

    if (added.length > 0 || removed.length > 0) {
      await notificationService.sendAdminNotification({
        recipientId: target._id,
        eventType: 'ADMIN_PERMISSION_CHANGED',
        title: 'Trưởng phòng vừa cập nhật quyền của bạn',
        body: `${actor.full_name} đã cập nhật quyền cho bạn.${added.length ? ` Cấp thêm: ${added.join(', ')}.` : ''}${removed.length ? ` Thu hồi: ${removed.join(', ')}.` : ''} Lý do: ${cleanReason}`,
        link: '/admin',
        metadata: { added, removed, presetName },
      });
    }

    const breakdown = await permissionService.getPermissionBreakdown(target);
    return {
      version: target.version,
      ...breakdown,
    };
  }

  /**
   * Áp dụng Gói quyền gợi ý một cách nguyên tử (FR-HD-04, TC-24)
   * Nếu có bất kỳ quyền nào vi phạm BR-01 -> KHÔNG cấp quyền nào và trả rõ danh sách vi phạm.
   */
  async applyPresetByHead({
    actor,
    targetId,
    presetId,
    presetName,
    reason,
    expires_at = null,
    version,
    ip = '',
    userAgent = '',
  }) {
    const actorDept = await permissionService.getPopulatedDepartment(actor);
    if (!actorDept || !actorDept.is_active || actorDept.deleted_at) {
      throw createAuthError(403, AUTH_ERROR_CODES.DEPARTMENT_INACTIVE, 'Phòng ban đang bị vô hiệu hóa');
    }

    const deptDoc = await Department.findById(actorDept._id).lean();
    const preset = (deptDoc?.presets || []).find(
      (p) =>
        (presetId && p._id.toString() === presetId.toString()) ||
        (presetName && p.name.toLowerCase() === presetName.trim().toLowerCase())
    );

    if (!preset) {
      throw createAuthError(404, 'PRESET_NOT_FOUND', 'Gói quyền gợi ý không tồn tại trong phòng ban');
    }

    const target = await User.findOne({ _id: targetId, deleted_at: null })
      .populate('role_id')
      .populate('department_id');
    if (!target) {
      throw createAuthError(404, 'NOT_FOUND', 'Nhân viên không tồn tại');
    }

    // Kiểm tra nguyên tử toàn bộ các quyền trong gói và thu thập toàn bộ lỗi vi phạm
    const violations = [];
    const perms = preset.permissions || [];
    for (const perm of perms) {
      try {
        await this.assertCanGrant(actor, target, perm, {
          batchPerms: perms,
          effect: 'ALLOW',
        });
      } catch (err) {
        violations.push({
          permission: perm,
          code: err.errorCode || 'FORBIDDEN',
          message: err.message,
        });
      }
    }

    if (violations.length > 0) {
      const firstCode = violations[0].code;
      const status = firstCode === AUTH_ERROR_CODES.MISSING_DEPENDENCY ? 422 : 403;
      throw createAuthError(
        status,
        firstCode,
        `Không thể áp dụng gói quyền '${preset.name}' vì có ${violations.length} quyền vi phạm điều kiện ủy quyền`,
        { violations }
      );
    }

    return await this.updateMemberPermissionsByHead({
      actor,
      targetId,
      grant: perms,
      revoke: [],
      reason,
      expires_at,
      version,
      presetName: preset.name,
      ip,
      userAgent,
    });
  }
}

module.exports = new GrantService();
