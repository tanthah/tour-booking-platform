const crypto = require('crypto');
const User = require('../../auth/models/user.model');
const Role = require('../../rbac/models/role.model');
const Department = require('../../rbac/models/department.model');
const auditLogService = require('../../audit/services/auditLog.service');
const notificationService = require('../../notifications/services/notification.service');
const permissionService = require('../../rbac/services/permission.service');
const staffInviteService = require('../../auth/services/staff-invite.service');
const manageTeamService = require('./manage-team.service');
const { AUTH_ERROR_CODES, createAuthError } = require('../../../common/constants/error-codes');
const { buildSafeRegex } = require('../../../common/utils/regex.util');

function validateReason(reason) {
  if (!reason || typeof reason !== 'string' || reason.trim().length < 10) {
    throw createAuthError(400, 'VALIDATION_ERROR', 'Lý do là bắt buộc và tối thiểu 10 ký tự (BR-12)');
  }
  return reason.trim();
}

function assertVersion(user, expectedVersion) {
  if (expectedVersion !== undefined && expectedVersion !== null) {
    const num = Number(expectedVersion);
    if (!Number.isNaN(num) && num !== (user.version || 1)) {
      throw createAuthError(
        409,
        AUTH_ERROR_CODES.VERSION_CONFLICT,
        'Dữ liệu người dùng đã bị người khác cập nhật, vui lòng tải lại.',
        { current_version: user.version || 1 }
      );
    }
  }
}

class StaffAccountService {
  async _countActiveAdmins() {
    const adminRole = await Role.findOne({ code: 'admin' }).lean();
    if (!adminRole) return 0;
    return User.countDocuments({
      status: 'ACTIVE',
      deleted_at: null,
      $or: [{ role_id: adminRole._id }, { roles: 'ADMIN' }],
    });
  }

  async _notifyNewMemberInDepartment(dept, newMember, actor) {
    const recipientIds = [];
    if (dept.head_id && dept.head_id.toString() !== actor._id.toString()) {
      recipientIds.push(dept.head_id);
    } else if (!dept.head_id) {
      const adminRole = await Role.findOne({ code: 'admin' }).lean();
      if (adminRole) {
        const admins = await User.find({
          role_id: adminRole._id,
          status: 'ACTIVE',
          deleted_at: null,
        })
          .select('_id')
          .lean();
        admins.forEach((a) => recipientIds.push(a._id));
      }
    }

    for (const recipientId of recipientIds) {
      await notificationService.sendAdminNotification({
        recipientId,
        eventType: 'ADMIN_NEW_EMPLOYEE',
        title: 'Nhân viên mới gia nhập phòng ban',
        body: `Nhân viên ${newMember.full_name} (${newMember.email}) vừa gia nhập phòng ${dept.name} và chưa được cấp quyền nghiệp vụ nào.`,
        link: '/admin/my-team',
        metadata: {
          department_id: dept._id,
          staff_id: newMember._id,
        },
      });
    }
  }

  /**
   * Danh sách tài khoản Nhân viên & Admin (tách riêng khỏi Khách hàng — FR-ST-02)
   */
  async listStaff({ page = 1, limit = 20, department_id, position, status, search } = {}) {
    const [customerRole, adminRole] = await Promise.all([
      Role.findOne({ code: 'customer' }).lean(),
      Role.findOne({ code: 'admin' }).lean(),
    ]);
    const baseFilter = { deleted_at: null };
    if (customerRole) {
      baseFilter.role_id = { $ne: customerRole._id };
    }
    const filter = { ...baseFilter };

    if (department_id) filter.department_id = department_id;
    if (position) filter.position = position;
    if (status) filter.status = status;

    const regex = buildSafeRegex(search, 'i');
    if (regex) {
      filter.$or = [{ full_name: regex }, { email: regex }, { phone: regex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [users, total, summaryAgg] = await Promise.all([
      User.find(filter)
        .populate('role_id', 'code name')
        .populate('department_id', 'code name is_active')
        .populate('created_by', 'full_name email')
        .select('-password_hash')
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      User.countDocuments(filter),
      User.aggregate([
        { $match: baseFilter },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            active: { $sum: { $cond: [{ $eq: ['$status', 'ACTIVE'] }, 1, 0] } },
            locked: { $sum: { $cond: [{ $eq: ['$status', 'LOCKED'] }, 1, 0] } },
            inactive: { $sum: { $cond: [{ $eq: ['$status', 'INACTIVE'] }, 1, 0] } },
            heads: { $sum: { $cond: [{ $eq: ['$position', 'HEAD'] }, 1, 0] } },
            admins: adminRole
              ? { $sum: { $cond: [{ $eq: ['$role_id', adminRole._id] }, 1, 0] } }
              : { $sum: 0 },
          },
        },
      ]),
    ]);

    const rawSummary = summaryAgg[0] || {};
    const summary = {
      total: rawSummary.total || 0,
      active: rawSummary.active || 0,
      locked: rawSummary.locked || 0,
      inactive: rawSummary.inactive || 0,
      heads: rawSummary.heads || 0,
      admins: rawSummary.admins || 0,
    };

    return {
      items: users,
      summary,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        total_pages: Math.ceil(total / limitNum),
      },
    };
  }

  /**
   * Xem chi tiết quyền hiệu lực của 1 nhân viên (FR-AD-05)
   */
  async getStaffPermissions(staffId) {
    const user = await User.findOne({ _id: staffId, deleted_at: null })
      .populate('role_id')
      .populate('department_id')
      .populate('permission_overrides.granted_by', 'full_name email position')
      .select('-password_hash');

    if (!user) {
      throw createAuthError(404, 'NOT_FOUND', 'Nhân viên không tồn tại');
    }

    const breakdown = await permissionService.getPermissionBreakdown(user);
    return {
      user: {
        _id: user._id,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        status: user.status,
        position: user.position,
        version: user.version || 1,
        role: user.role_id ? { _id: user.role_id._id, code: user.role_id.code, name: user.role_id.name } : null,
      },
      ...breakdown,
    };
  }

  /**
   * Admin tạo trực tiếp tài khoản email đăng nhập nhân viên (FR-ST-01, TC-26)
   */
  async createStaffByAdmin({
    actor,
    full_name,
    email,
    phone,
    temp_password,
    department_id,
    position = 'MEMBER',
    reason,
    ip = '',
    userAgent = '',
  }) {
    const cleanReason = validateReason(reason);
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await User.findOne({ email: normalizedEmail }).lean();
    if (existing) {
      throw createAuthError(409, AUTH_ERROR_CODES.EMAIL_ALREADY_EXISTS, 'Email đăng nhập đã tồn tại trong hệ thống');
    }

    const dept = await Department.findOne({ _id: department_id, deleted_at: null });
    if (!dept) {
      throw createAuthError(404, 'NOT_FOUND', 'Phòng ban không tồn tại');
    }
    if (!dept.is_active) {
      throw createAuthError(403, AUTH_ERROR_CODES.DEPARTMENT_INACTIVE, 'Phòng ban đang bị vô hiệu hóa');
    }

    const cleanPosition = position === 'HEAD' ? 'HEAD' : 'MEMBER';
    if (cleanPosition === 'HEAD' && dept.head_id) {
      throw createAuthError(
        409,
        AUTH_ERROR_CODES.HEAD_EXISTS,
        `Phòng ban '${dept.name}' đã có Trưởng phòng đang hoạt động. Vui lòng dùng chức năng Đổi Trưởng phòng.`
      );
    }

    const staffRole = await Role.findOne({ code: 'staff' });
    if (!staffRole) {
      throw createAuthError(500, 'SYSTEM_CONFIG_ERROR', 'Chưa khởi tạo vai trò staff (hãy chạy seedAuthorization.js)');
    }

    const now = new Date();
    const hasTempPassword = Boolean(temp_password && String(temp_password).trim().length >= 8);
    // Nếu không truyền temp_password (luồng X4-A: link đặt mật khẩu 48h) -> sinh chuỗi bí mật ngẫu nhiên không đoán được
    const initialPassword = hasTempPassword
      ? temp_password
      : crypto.randomBytes(24).toString('hex');

    const newUser = new User({
      full_name: full_name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      password_hash: initialPassword,
      status: 'ACTIVE',
      roles: ['STAFF'],
      role_id: staffRole._id,
      department_id: dept._id,
      position: cleanPosition,
      joined_department_at: now,
      created_by: actor._id,
      must_change_password: true,
      permission_overrides: [],
      version: 1,
    });

    await newUser.save();

    if (cleanPosition === 'HEAD') {
      dept.head_id = newUser._id;
      dept.version = (dept.version || 1) + 1;
      await dept.save();
    }

    let inviteSent = false;
    let inviteExpiryHours = null;
    if (!hasTempPassword) {
      try {
        const inviteMeta = await staffInviteService.createAndSendStaffInvite({
          user: newUser,
          actorId: actor._id,
          departmentName: dept.name,
        });
        inviteSent = true;
        inviteExpiryHours = inviteMeta.expiry_hours;
      } catch (inviteErr) {
        console.error('[StaffAccountService] Lỗi gửi email link đặt mật khẩu nhân viên:', inviteErr.message);
      }
    }

    await auditLogService.log({
      actor_user_id: actor._id,
      target_user_id: newUser._id,
      department_id: dept._id,
      action: 'CREATE_STAFF_ACCOUNT',
      resource: 'User',
      old_value: null,
      new_value: {
        email: newUser.email,
        full_name: newUser.full_name,
        department_code: dept.code,
        position: cleanPosition,
        must_change_password: true,
        onboarding_mode: hasTempPassword ? 'TEMP_PASSWORD' : 'INVITE_LINK',
      },
      reason: cleanReason,
      ip_address: ip,
      user_agent: userAgent,
    });

    if (cleanPosition === 'MEMBER') {
      await this._notifyNewMemberInDepartment(dept, newUser, actor);
    }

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
   * Admin gán phòng, chuyển phòng, nâng cấp khách hàng thành nhân viên, hoặc thu hồi tư cách nhân viên
   * (FR-ST-03, FR-ST-06, FR-ST-07, BR-06, BR-09)
   */
  async assignDepartment({
    actor,
    targetId,
    action = 'ASSIGN',
    department_id = null,
    position = 'MEMBER',
    reason,
    version,
    ip = '',
    userAgent = '',
  }) {
    const cleanReason = validateReason(reason);

    if (actor._id.toString() === targetId.toString()) {
      throw createAuthError(403, AUTH_ERROR_CODES.GRANT_SELF, 'Bạn không thể tự thay đổi phòng ban hoặc vai trò của chính mình');
    }

    const target = await User.findOne({ _id: targetId, deleted_at: null })
      .populate('role_id')
      .populate('department_id');

    if (!target) {
      throw createAuthError(404, 'NOT_FOUND', 'Người dùng không tồn tại');
    }

    assertVersion(target, version);

    const isTargetAdmin = target.role_id?.code === 'admin';
    if (isTargetAdmin) {
      const activeAdmins = await this._countActiveAdmins();
      if (activeAdmins <= 1) {
        throw createAuthError(400, 'LAST_ADMIN_PROTECTED', 'Không thể hạ vai trò của Quản trị viên duy nhất đang hoạt động');
      }
    }

    const oldSnapshot = {
      role: target.role_id?.code || null,
      department_id: target.department_id?._id?.toString() || null,
      position: target.position || null,
    };

    // Trường hợp thu hồi tư cách nhân viên -> đưa về customer (FR-ST-07)
    if (action === 'REVOKE_STAFF' || !department_id) {
      const customerRole = await Role.findOne({ code: 'customer' });
      if (!customerRole) {
        throw createAuthError(500, 'SYSTEM_CONFIG_ERROR', 'Chưa khởi tạo vai trò customer');
      }

      if (target.department_id) {
        await Department.updateMany(
          { head_id: target._id },
          { $set: { head_id: null }, $inc: { version: 1 } }
        );
      }

      target.role_id = customerRole._id;
      target.roles = ['CUSTOMER'];
      target.department_id = null;
      target.position = null;
      target.joined_department_at = null;
      target.permission_overrides = [];
      target.version = (target.version || 1) + 1;
      await target.save();

      await auditLogService.log({
        actor_user_id: actor._id,
        target_user_id: target._id,
        department_id: oldSnapshot.department_id || null,
        action: 'ASSIGN_DEPARTMENT',
        resource: 'User',
        old_value: oldSnapshot,
        new_value: { role: 'customer', department_id: null, position: null },
        reason: cleanReason,
        ip_address: ip,
        user_agent: userAgent,
      });

      return await User.findById(target._id)
        .populate('role_id', 'code name')
        .select('-password_hash')
        .lean();
    }

    // Gán vào phòng mới hoặc chuyển phòng (FR-ST-03, FR-ST-06, BR-06)
    if (target.status !== 'ACTIVE') {
      throw createAuthError(400, 'USER_INACTIVE', 'Chỉ có thể gán tài khoản đã xác thực và đang hoạt động vào phòng ban');
    }

    const targetDept = await Department.findOne({ _id: department_id, deleted_at: null });
    if (!targetDept) {
      throw createAuthError(404, 'NOT_FOUND', 'Phòng ban đích không tồn tại');
    }
    if (!targetDept.is_active) {
      throw createAuthError(403, AUTH_ERROR_CODES.DEPARTMENT_INACTIVE, 'Phòng ban đích đang bị vô hiệu hóa');
    }

    const nextPosition = position === 'HEAD' ? 'HEAD' : 'MEMBER';
    const isMovingDept =
      !oldSnapshot.department_id || oldSnapshot.department_id !== targetDept._id.toString();

    if (nextPosition === 'HEAD' && targetDept.head_id && targetDept.head_id.toString() !== target._id.toString()) {
      throw createAuthError(
        409,
        AUTH_ERROR_CODES.HEAD_EXISTS,
        `Phòng ban '${targetDept.name}' đã có Trưởng phòng. Hãy dùng chức năng Đổi Trưởng phòng.`
      );
    }

    // Gỡ head_id ở phòng cũ nếu target từng là Trưởng phòng ở phòng cũ
    if (isMovingDept && oldSnapshot.department_id) {
      await Department.updateMany(
        { head_id: target._id, _id: { $ne: targetDept._id } },
        { $set: { head_id: null }, $inc: { version: 1 } }
      );
    }

    const staffRole = await Role.findOne({ code: 'staff' });
    if (!staffRole) {
      throw createAuthError(500, 'SYSTEM_CONFIG_ERROR', 'Chưa khởi tạo vai trò staff');
    }

    target.role_id = staffRole._id;
    target.roles = ['STAFF'];
    target.department_id = targetDept._id;
    // BR-06: Chuyển phòng xóa sạch ngoại lệ cũ, chức vụ mặc định về MEMBER (trừ khi chỉ định HEAD phòng trống)
    if (isMovingDept) {
      target.position = nextPosition;
      target.joined_department_at = new Date();
      target.permission_overrides = [];
    } else {
      // Đổi chức vụ trong cùng phòng: nếu hạ từ HEAD về MEMBER -> xóa sạch overrides (BR-06)
      if (target.position === 'HEAD' && nextPosition === 'MEMBER') {
        target.permission_overrides = [];
        await Department.updateOne(
          { _id: targetDept._id, head_id: target._id },
          { $set: { head_id: null }, $inc: { version: 1 } }
        );
      }
      target.position = nextPosition;
    }
    target.version = (target.version || 1) + 1;
    await target.save();

    if (nextPosition === 'HEAD') {
      targetDept.head_id = target._id;
      targetDept.version = (targetDept.version || 1) + 1;
      await targetDept.save();
    }

    await auditLogService.log({
      actor_user_id: actor._id,
      target_user_id: target._id,
      department_id: targetDept._id,
      action: 'ASSIGN_DEPARTMENT',
      resource: 'User',
      old_value: oldSnapshot,
      new_value: { role: 'staff', department_id: targetDept._id.toString(), position: target.position },
      reason: cleanReason,
      ip_address: ip,
      user_agent: userAgent,
    });

    if (isMovingDept && target.position === 'MEMBER') {
      await this._notifyNewMemberInDepartment(targetDept, target, actor);
    }

    return await User.findById(target._id)
      .populate('role_id', 'code name')
      .populate('department_id', 'code name is_active')
      .select('-password_hash')
      .lean();
  }

  /**
   * Khóa / mở khóa tài khoản nhân viên hoặc khách hàng (FR-ST-08, BR-09)
   */
  async changeStatus({ actor, targetId, status, reason = '', ip = '', userAgent = '' }) {
    const target = await User.findOne({ _id: targetId, deleted_at: null }).populate('role_id');
    if (!target) {
      throw createAuthError(404, 'NOT_FOUND', 'Người dùng không tồn tại');
    }

    if (actor._id.toString() === target._id.toString() && status !== 'ACTIVE') {
      throw createAuthError(400, AUTH_ERROR_CODES.GRANT_SELF, 'Bạn không thể tự khóa hoặc vô hiệu hóa tài khoản của chính mình');
    }

    const isTargetAdmin = target.role_id?.code === 'admin' || (target.roles && target.roles.includes('ADMIN'));
    if (isTargetAdmin && status !== 'ACTIVE') {
      const activeAdminCount = await this._countActiveAdmins();
      if (activeAdminCount <= 1) {
        throw createAuthError(400, 'LAST_ADMIN_PROTECTED', 'Không thể khóa hoặc vô hiệu hóa Quản trị viên duy nhất đang hoạt động');
      }
    }

    const oldStatus = target.status;
    target.status = status;
    await target.save();

    await auditLogService.log({
      actor_user_id: actor._id,
      target_user_id: target._id,
      department_id: target.department_id || null,
      action: 'CHANGE_STATUS',
      resource: 'User',
      old_value: { status: oldStatus },
      new_value: { status },
      reason,
      ip_address: ip,
      user_agent: userAgent,
    });

    return {
      _id: target._id,
      status: target.status,
    };
  }

  /**
   * Ủy thác các nghiệp vụ Nhóm của tôi sang manageTeamService để bảo toàn tương thích test/caller
   */
  async createStaffByHead(payload) {
    return manageTeamService.createStaffByHead(payload);
  }

  async getTeamMembers(actor) {
    return manageTeamService.getTeamMembers(actor);
  }

  async getTeamMemberPermissions(actor, targetId) {
    return manageTeamService.getTeamMemberPermissions(actor, targetId);
  }

  async getTeamHistory(actor, query) {
    return manageTeamService.getTeamHistory(actor, query);
  }
}

module.exports = new StaffAccountService();
