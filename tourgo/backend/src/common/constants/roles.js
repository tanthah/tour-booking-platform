/**
 * Hằng số vai trò (Role) và chức vụ phòng ban (Position) dùng chung cho toàn hệ thống TourGo.
 * Khớp 100% với Role.code trong MongoDB (lowercase) và mô hình RBAC Phòng ban v2.0.
 */

const ROLES = Object.freeze({
  ADMIN: 'admin',
  STAFF: 'staff',
  CUSTOMER: 'customer',
});

const LEGACY_ROLES = Object.freeze({
  ADMIN: 'ADMIN',
  STAFF: 'STAFF',
  CUSTOMER: 'CUSTOMER',
});

const STAFF_POSITIONS = Object.freeze({
  HEAD: 'HEAD',
  MEMBER: 'MEMBER',
});

const ALL_ROLE_CODES = Object.freeze(Object.values(ROLES));
const ADMIN_PANEL_ROLES = Object.freeze([ROLES.ADMIN, ROLES.STAFF]);

module.exports = {
  ROLES,
  LEGACY_ROLES,
  STAFF_POSITIONS,
  ALL_ROLE_CODES,
  ADMIN_PANEL_ROLES,
};
