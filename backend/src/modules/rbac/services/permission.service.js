const Role = require('../models/role.model');
const Department = require('../models/department.model');
const {
  ALL_PERMISSIONS,
  PERMISSION_META,
  PERMISSION_LEVELS,
  PERMISSIONS,
} = require('../../../common/constants/permission-keys');

function isLegacyFallbackEnabled() {
  return process.env.LEGACY_STAFF_FALLBACK === 'true';
}

class PermissionService {
  /**
   * Lấy Role đầy đủ của User (tránh query lặp nếu đã populate)
   */
  async getPopulatedRole(user) {
    if (!user) return null;
    if (user.role_id && typeof user.role_id === 'object' && user.role_id.code) {
      return user.role_id;
    }
    if (user.role_id) {
      return await Role.findById(user.role_id).lean();
    }
    // Backward compatibility cho tài khoản rất cũ chưa có role_id
    if (Array.isArray(user.roles) && user.roles.includes('ADMIN')) {
      return await Role.findOne({ code: 'admin' }).lean();
    }
    if (Array.isArray(user.roles) && user.roles.includes('CUSTOMER')) {
      return await Role.findOne({ code: 'customer' }).lean();
    }
    return null;
  }

  /**
   * Lấy Department đầy đủ của User (tránh query lặp nếu đã populate)
   */
  async getPopulatedDepartment(user) {
    if (!user) return null;
    const deptRef = user.department || user.department_id;
    if (!deptRef) return null;
    if (typeof deptRef === 'object' && deptRef.code && Array.isArray(deptRef.allowed_permissions)) {
      return deptRef;
    }
    return await Department.findById(deptRef)
      .populate('head_id', 'full_name email phone')
      .lean();
  }

  /**
   * Kiểm tra tài khoản có phải Admin hay không
   */
  async isAdmin(user) {
    if (!user || user.status !== 'ACTIVE' || user.deleted_at) return false;
    const role = await this.getPopulatedRole(user);
    return role?.code === 'admin';
  }

  /**
   * Kiểm tra tài khoản có được phép truy cập khu vực quản trị (/admin) hay không (FR-AU-04)
   */
  async canAccessAdmin(user) {
    if (!user || user.status !== 'ACTIVE' || user.deleted_at) return false;
    const role = await this.getPopulatedRole(user);
    if (!role || role.is_active === false) return false;

    if (role.code === 'admin') return true;
    if (role.code === 'staff') {
      const dept = await this.getPopulatedDepartment(user);
      return Boolean(dept && !dept.deleted_at);
    }

    // Legacy fallback cho vai trò cũ (tour_staff, booking_staff) khi bật cờ
    if (isLegacyFallbackEnabled() && role.code !== 'customer') {
      return true;
    }

    return false;
  }

  /**
   * Tính danh sách quyền hiệu lực theo công thức Đặc tả v2.0 (Mục 2.3 & Phụ lục B):
   * - Admin               -> ALL_PERMISSIONS
   * - Customer            -> []
   * - Staff MEMBER        -> ( {} + ALLOW còn hạn - DENY còn hạn ) ∩ allowed_permissions
   * - Staff HEAD          -> ( head_permissions + ALLOW còn hạn - DENY còn hạn ) ∩ allowed_permissions
   * - Inactive/Deleted/Dept inactive -> []
   */
  async getEffectivePermissions(user) {
    if (!user || user.status !== 'ACTIVE' || user.deleted_at) {
      return [];
    }

    const role = await this.getPopulatedRole(user);
    if (!role || role.is_active === false) {
      return [];
    }

    if (role.code === 'admin') {
      return [...ALL_PERMISSIONS];
    }

    if (role.code === 'customer') {
      return [];
    }

    const dept = await this.getPopulatedDepartment(user);

    // Nếu user có phòng ban -> luôn tính theo mô hình phòng ban mới
    if (dept) {
      if (!dept.is_active || dept.deleted_at) {
        return [];
      }

      const base = new Set(
        user.position === 'HEAD' && Array.isArray(dept.head_permissions)
          ? dept.head_permissions
          : []
      );

      const now = Date.now();
      const overrides = Array.isArray(user.permission_overrides) ? user.permission_overrides : [];

      // Pass 1: áp dụng ALLOW còn hạn
      for (const o of overrides) {
        if (!o || !o.permission) continue;
        if (o.expires_at && new Date(o.expires_at).getTime() < now) continue;
        if (o.effect === 'ALLOW') {
          base.add(o.permission);
        }
      }

      // Pass 2: áp dụng DENY còn hạn sau cùng (BR-03: DENY luôn thắng)
      for (const o of overrides) {
        if (!o || !o.permission) continue;
        if (o.expires_at && new Date(o.expires_at).getTime() < now) continue;
        if (o.effect === 'DENY') {
          base.delete(o.permission);
        }
      }

      // Giao với trần quyền phòng (BR-02 / BR-05)
      const ceiling = new Set(Array.isArray(dept.allowed_permissions) ? dept.allowed_permissions : []);
      return Array.from(base).filter((p) => ceiling.has(p));
    }

    // Không có phòng ban: nếu bật LEGACY_STAFF_FALLBACK và role cũ có permissions
    if (isLegacyFallbackEnabled() && Array.isArray(role.permissions)) {
      const base = new Set(role.permissions);
      const now = Date.now();
      const overrides = Array.isArray(user.permission_overrides) ? user.permission_overrides : [];
      for (const o of overrides) {
        if (!o || !o.permission) continue;
        if (o.expires_at && new Date(o.expires_at).getTime() < now) continue;
        if (o.effect === 'ALLOW') base.add(o.permission);
      }
      for (const o of overrides) {
        if (!o || !o.permission) continue;
        if (o.expires_at && new Date(o.expires_at).getTime() < now) continue;
        if (o.effect === 'DENY') base.delete(o.permission);
      }
      return Array.from(base);
    }

    return [];
  }

  /**
   * Danh sách mã quyền mà Trưởng phòng hiện tại được phép ủy quyền cho nhân viên MEMBER (BR-01)
   */
  async getGrantablePermissions(user, precomputedEffective = null) {
    if (!user || user.status !== 'ACTIVE' || user.deleted_at) return [];
    if (user.position !== 'HEAD') return [];

    const dept = await this.getPopulatedDepartment(user);
    if (!dept || !dept.is_active || dept.deleted_at) return [];

    const effective =
      Array.isArray(precomputedEffective)
        ? precomputedEffective
        : await this.getEffectivePermissions(user);

    if (!effective.includes(PERMISSIONS.STAFF_GRANT)) {
      return [];
    }

    const ceiling = new Set(dept.allowed_permissions || []);
    return effective.filter(
      (code) =>
        ceiling.has(code) &&
        PERMISSION_META[code]?.level === PERMISSION_LEVELS.DELEGABLE
    );
  }

  /**
   * Phân rã chi tiết quyền hiệu lực của một nhân viên (cho màn hình Admin FR-AD-05)
   */
  async getPermissionBreakdown(user) {
    const role = await this.getPopulatedRole(user);
    const dept = await this.getPopulatedDepartment(user);
    const effective = await this.getEffectivePermissions(user);

    if (role?.code === 'admin') {
      return {
        is_admin: true,
        department: null,
        position: null,
        ceiling_permissions: ALL_PERMISSIONS,
        base_permissions: ALL_PERMISSIONS,
        overrides: [],
        out_of_ceiling_permissions: [],
        effective_permissions: effective,
      };
    }

    const ceiling = dept ? dept.allowed_permissions || [] : [];
    const ceilingSet = new Set(ceiling);
    const basePermissions =
      dept && dept.is_active && !dept.deleted_at && user.position === 'HEAD'
        ? (dept.head_permissions || []).filter((p) => ceilingSet.has(p))
        : [];

    const now = Date.now();
    const outOfCeiling = [];
    const detailedOverrides = (user.permission_overrides || []).map((o) => {
      const obj = typeof o.toObject === 'function' ? o.toObject() : { ...o };
      const isExpired = Boolean(obj.expires_at && new Date(obj.expires_at).getTime() < now);
      const outOfCeil = Boolean(dept && !ceilingSet.has(obj.permission));
      if (outOfCeil && !isExpired && obj.effect === 'ALLOW') {
        outOfCeiling.push(obj.permission);
      }
      return {
        ...obj,
        is_expired: isExpired,
        out_of_ceiling: outOfCeil,
      };
    });

    return {
      is_admin: false,
      department: dept
        ? {
            _id: dept._id,
            code: dept.code,
            name: dept.name,
            is_active: dept.is_active,
          }
        : null,
      position: user.position || null,
      ceiling_permissions: ceiling,
      base_permissions: basePermissions,
      overrides: detailedOverrides,
      out_of_ceiling_permissions: Array.from(new Set(outOfCeiling)),
      effective_permissions: effective,
    };
  }

  /**
   * Chuẩn hóa payload user cho POST /api/auth/login và GET /api/auth/me (FR-AU-03)
   */
  async buildAuthUserPayload(user) {
    const role = await this.getPopulatedRole(user);
    const dept = await this.getPopulatedDepartment(user);
    const permissions = await this.getEffectivePermissions(user);
    const canAccess = await this.canAccessAdmin(user);
    const grantable = await this.getGrantablePermissions(user, permissions);

    const userObj = typeof user.toJSON === 'function' ? user.toJSON() : { ...user };
    delete userObj.password_hash;

    userObj.role = role
      ? {
          _id: role._id,
          code: role.code,
          name: role.name,
        }
      : null;

    userObj.department = dept
      ? {
          _id: dept._id,
          code: dept.code,
          name: dept.name,
          is_active: dept.is_active,
          head:
            dept.head_id && typeof dept.head_id === 'object' && dept.head_id.full_name
              ? {
                  _id: dept.head_id._id,
                  full_name: dept.head_id.full_name,
                  email: dept.head_id.email,
                  phone: dept.head_id.phone || null,
                }
              : null,
        }
      : null;

    userObj.position = user.position || null;
    userObj.permissions = permissions;
    userObj.can_access_admin = canAccess;
    userObj.must_change_password = Boolean(user.must_change_password);
    userObj.grantable_permissions = grantable;

    return userObj;
  }

  /**
   * Kiểm tra người dùng có ít nhất một quyền trong requiredPermission (OR logic)
   * Ưu tiên dùng req.user.permissions đã tính ở authenticate middleware để không query lại DB.
   */
  async hasPermission(user, requiredPermission) {
    if (!user || user.status !== 'ACTIVE' || user.deleted_at) {
      return false;
    }

    const permsToCheck = Array.isArray(requiredPermission)
      ? requiredPermission
      : [requiredPermission];

    const effective =
      user._permissionsComputed && Array.isArray(user.permissions)
        ? user.permissions
        : await this.getEffectivePermissions(user);

    const effectiveSet = new Set(effective);
    return permsToCheck.some((p) => effectiveSet.has(p));
  }
}

module.exports = new PermissionService();
