const User = require('../../auth/models/user.model');
const Department = require('../models/department.model');
const auditLogService = require('../../audit/services/auditLog.service');
const notificationService = require('../../notifications/services/notification.service');
const permissionService = require('./permission.service');
const grantValidationService = require('./grant-validation.service');
const { AUTH_ERROR_CODES, createAuthError } = require('../../../common/constants/error-codes');

class GrantService {
  /**
   * Ủy thác kiểm tra điều kiện cấp quyền sang grantValidationService để bảo toàn API service
   */
  async assertCanGrant(actor, target, perm, options = {}) {
    return grantValidationService.assertCanGrant(actor, target, perm, options);
  }

  _assertDependencies(perm, targetEffective, batchPerms = []) {
    return grantValidationService.assertDependencies(perm, targetEffective, batchPerms);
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
    const cleanReason = grantValidationService.validateReason(reason);

    const target = await User.findOne({ _id: targetId, deleted_at: null })
      .populate('role_id')
      .populate('department_id');

    if (!target) {
      throw createAuthError(404, 'NOT_FOUND', 'Người dùng không tồn tại');
    }

    if (actor._id.toString() === target._id.toString()) {
      throw createAuthError(403, AUTH_ERROR_CODES.GRANT_SELF, 'Bạn không thể tự cấu hình quyền cho chính mình');
    }

    grantValidationService.assertVersion(target, version);

    const allowBatch = overrides
      .filter((o) => o && o.effect === 'ALLOW')
      .map((o) => o.permission);

    const now = new Date();
    const normalizedOverrides = [];

    for (const item of overrides) {
      if (!item || !item.permission || !['ALLOW', 'DENY'].includes(item.effect)) {
        throw createAuthError(400, 'VALIDATION_ERROR', 'Cấu trúc ngoại lệ quyền không hợp lệ');
      }
      const exp = grantValidationService.validateExpiresAt(item.expires_at);
      await grantValidationService.assertCanGrant(actor, target, item.permission, {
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
    const cleanReason = grantValidationService.validateReason(reason);
    const expiryDate = grantValidationService.validateExpiresAt(expires_at);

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

    const actorDept = await grantValidationService.assertHeadScopeForMember(actor, target);
    grantValidationService.assertVersion(target, version);

    const existingOverrides = target.permission_overrides || [];
    grantValidationService.assertNoAdminLocks(existingOverrides, grantList, revokeList);

    for (const perm of grantList) {
      await grantValidationService.assertCanGrant(actor, target, perm, {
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
        await grantValidationService.assertCanGrant(actor, target, perm, {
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
