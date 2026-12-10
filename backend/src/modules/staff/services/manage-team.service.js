const crypto = require('crypto');
const User = require('../../auth/models/user.model');
const Role = require('../../rbac/models/role.model');
const AuditLog = require('../../audit/models/auditLog.model');
const auditLogService = require('../../audit/services/auditLog.service');
const permissionService = require('../../rbac/services/permission.service');
const staffInviteService = require('../../auth/services/staff-invite.service');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const { AUTH_ERROR_CODES, createAuthError } = require('../../../common/constants/error-codes');

function validateReason(reason) {
  if (!reason || typeof reason !== 'string' || reason.trim().length < 10) {
    throw createAuthError(400, 'VALIDATION_ERROR', 'Lý do là bắt buộc và tối thiểu 10 ký tự (BR-12)');
  }
  return reason.trim();
}

class ManageTeamService {
  /**
   * Trưởng phòng tạo tài khoản email đăng nhập nhân viên mới cho phòng mình (FR-HD-09, BR-14, TC-27, TC-28)
   * Khóa cứng: role = staff, department_id = phòng của TP, position = MEMBER, overrides = [], must_change_password = true.
   */
  async createStaffByHead({
    actor,
    full_name,
    email,
    phone,
    temp_password,
    reason,
    ip = '',
    userAgent = '',
  }) {
    const actorEffective = await permissionService.getEffectivePermissions(actor);
    if (actor.position !== 'HEAD' || !actorEffective.includes(PERMISSIONS.STAFF_CREATE)) {
      throw createAuthError(
        403,
        AUTH_ERROR_CODES.PERMISSION_DENIED,
        'Bạn không có quyền tạo tài khoản nhân viên cho phòng ban',
        { required: [PERMISSIONS.STAFF_CREATE] }
      );
    }

    const actorDept = await permissionService.getPopulatedDepartment(actor);
    if (!actorDept || !actorDept.is_active || actorDept.deleted_at) {
      throw createAuthError(403, AUTH_ERROR_CODES.DEPARTMENT_INACTIVE, 'Phòng ban của bạn đang bị vô hiệu hóa');
    }

    const cleanReason = validateReason(reason);
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await User.findOne({ email: normalizedEmail }).lean();
    if (existing) {
      throw createAuthError(409, AUTH_ERROR_CODES.EMAIL_ALREADY_EXISTS, 'Email đăng nhập đã tồn tại trong hệ thống');
    }

    const staffRole = await Role.findOne({ code: 'staff' });
    if (!staffRole) {
      throw createAuthError(500, 'SYSTEM_CONFIG_ERROR', 'Chưa khởi tạo vai trò staff');
    }

    const now = new Date();
    const hasTempPassword = Boolean(temp_password && String(temp_password).trim().length >= 8);
    const initialPassword = hasTempPassword
      ? temp_password
      : crypto.randomBytes(24).toString('hex');

    // BR-14: Bỏ qua mọi department_id/role/position từ client — khóa cứng tại Backend
    const newUser = new User({
      full_name: full_name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      password_hash: initialPassword,
      status: 'ACTIVE',
      roles: ['STAFF'],
      role_id: staffRole._id,
      department_id: actorDept._id,
      position: 'MEMBER',
      joined_department_at: now,
      created_by: actor._id,
      must_change_password: true,
      permission_overrides: [],
      version: 1,
    });

    await newUser.save();

    let inviteSent = false;
    let inviteExpiryHours = null;
    if (!hasTempPassword) {
      try {
        const inviteMeta = await staffInviteService.createAndSendStaffInvite({
          user: newUser,
          actorId: actor._id,
          departmentName: actorDept.name,
        });
        inviteSent = true;
        inviteExpiryHours = inviteMeta.expiry_hours;
      } catch (inviteErr) {
        console.error('[ManageTeamService] Lỗi gửi email link đặt mật khẩu nhân viên:', inviteErr.message);
      }
    }

    await auditLogService.log({
      actor_user_id: actor._id,
      target_user_id: newUser._id,
      department_id: actorDept._id,
      action: 'CREATE_STAFF_ACCOUNT',
      resource: 'User',
      old_value: null,
      new_value: {
        email: newUser.email,
        full_name: newUser.full_name,
        department_code: actorDept.code,
        position: 'MEMBER',
        must_change_password: true,
        created_by_head: true,
        onboarding_mode: hasTempPassword ? 'TEMP_PASSWORD' : 'INVITE_LINK',
      },
      reason: cleanReason,
      ip_address: ip,
      user_agent: userAgent,
    });

    const createdDoc = await User.findById(newUser._id)
      .populate('role_id', 'code name')
      .populate('department_id', 'code name is_active')
      .select('-password_hash')
      .lean();

    return {
      ...createdDoc,
      invite_sent: inviteSent,
      invite_expiry_hours: inviteExpiryHours,
    };
  }

  /**
   * Trưởng phòng xem danh sách nhân viên cùng phòng (FR-HD-01)
   */
  async getTeamMembers(actor) {
    const dept = await permissionService.getPopulatedDepartment(actor);
    if (!dept || dept.deleted_at) {
      throw createAuthError(403, AUTH_ERROR_CODES.DEPARTMENT_INACTIVE, 'Bạn không thuộc phòng ban hợp lệ nào');
    }
    if (!dept.is_active) {
      throw createAuthError(403, AUTH_ERROR_CODES.DEPARTMENT_INACTIVE, 'Phòng ban của bạn đang bị vô hiệu hóa');
    }

    const members = await User.find({
      department_id: dept._id,
      deleted_at: null,
    })
      .populate('role_id', 'code name')
      .select('-password_hash')
      .sort({ position: 1, joined_department_at: -1 })
      .lean();

    const items = [];
    for (const m of members) {
      const effective = await permissionService.getEffectivePermissions({
        ...m,
        department_id: dept,
      });
      items.push({
        ...m,
        effective_permissions_count: effective.length,
        effective_permissions: effective,
      });
    }

    return {
      department: {
        _id: dept._id,
        code: dept.code,
        name: dept.name,
        allowed_permissions: dept.allowed_permissions || [],
        presets: dept.presets || [],
      },
      members: items,
    };
  }

  /**
   * Trưởng phòng xem chi tiết quyền của 1 nhân viên cùng phòng (FR-HD-01)
   */
  async getTeamMemberPermissions(actor, targetId) {
    const actorDept = await permissionService.getPopulatedDepartment(actor);
    if (!actorDept || !actorDept.is_active || actorDept.deleted_at) {
      throw createAuthError(403, AUTH_ERROR_CODES.DEPARTMENT_INACTIVE, 'Phòng ban của bạn đang bị vô hiệu hóa');
    }

    const target = await User.findOne({ _id: targetId, deleted_at: null })
      .populate('role_id')
      .populate('department_id')
      .populate('permission_overrides.granted_by', 'full_name email position')
      .select('-password_hash');

    if (!target) {
      throw createAuthError(404, 'NOT_FOUND', 'Nhân viên không tồn tại');
    }

    const targetDeptId = target.department_id?._id?.toString() || target.department_id?.toString();
    if (!targetDeptId || targetDeptId !== actorDept._id.toString()) {
      throw createAuthError(
        403,
        AUTH_ERROR_CODES.GRANT_CROSS_DEPARTMENT,
        'Bạn không có quyền xem nhân viên thuộc phòng ban khác'
      );
    }

    const breakdown = await permissionService.getPermissionBreakdown(target);
    return {
      user: {
        _id: target._id,
        full_name: target.full_name,
        email: target.email,
        phone: target.phone,
        status: target.status,
        position: target.position,
        joined_department_at: target.joined_department_at,
        version: target.version || 1,
      },
      ...breakdown,
    };
  }

  /**
   * Trưởng phòng xem lịch sử cấp/thu hồi quyền và tạo nhân viên trong phạm vi phòng mình (FR-HD-08)
   */
  async getTeamHistory(actor, { page = 1, limit = 20 } = {}) {
    const actorDept = await permissionService.getPopulatedDepartment(actor);
    if (!actorDept || !actorDept.is_active || actorDept.deleted_at) {
      throw createAuthError(403, AUTH_ERROR_CODES.DEPARTMENT_INACTIVE, 'Phòng ban của bạn đang bị vô hiệu hóa');
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const filter = {
      department_id: actorDept._id,
      action: {
        $in: [
          'CREATE_STAFF_ACCOUNT',
          'DELEGATED_GRANT',
          'DELEGATED_REVOKE',
          'GRANT_PERMISSION',
          'REVOKE_PERMISSION',
          'ASSIGN_DEPARTMENT',
          'SET_DEPARTMENT_HEAD',
        ],
      },
    };

    const [items, total] = await Promise.all([
      AuditLog.find(filter)
        .populate('actor_user_id', 'full_name email position')
        .populate('target_user_id', 'full_name email position')
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      AuditLog.countDocuments(filter),
    ]);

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
}

module.exports = new ManageTeamService();
