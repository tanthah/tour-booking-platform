const express = require('express');
const router = express.Router();
const manageTeamController = require('../controllers/manageTeam.controller');
const { authenticate } = require('../middlewares/authenticate');
const requirePermission = require('../middlewares/requirePermission');
const { PERMISSIONS } = require('../constants/permissionCodes');
const {
  userIdParamValidation,
  createStaffByHeadValidation,
  updateMemberPermissionsValidation,
  applyPresetValidation,
} = require('../validations/authorization.validation');

router.use(authenticate);

// Danh sách nhân viên cùng phòng
router.get('/team', requirePermission(PERMISSIONS.STAFF_VIEW), manageTeamController.getTeam);

// Nhật ký tạo nhân viên & cấp/thu hồi quyền trong phòng (đặt trước /team/:userId)
router.get('/team/history', requirePermission(PERMISSIONS.STAFF_VIEW), manageTeamController.getTeamHistory);

// Trưởng phòng tạo tài khoản email đăng nhập nhân viên mới cho phòng mình (Opt-in staff.create)
router.post(
  '/team/members',
  requirePermission(PERMISSIONS.STAFF_CREATE),
  createStaffByHeadValidation,
  manageTeamController.createTeamMember
);

// Danh sách quyền Trưởng phòng được phép ủy quyền
router.get('/grantable', requirePermission(PERMISSIONS.STAFF_GRANT), manageTeamController.getGrantablePermissions);

// Xem quyền hiện có của một nhân viên cùng phòng
router.get(
  '/team/:userId/permissions',
  requirePermission(PERMISSIONS.STAFF_VIEW),
  userIdParamValidation,
  manageTeamController.getMemberPermissions
);

// Cấp và thu hồi quyền theo grant[], revoke[]
router.put(
  '/team/:userId/permissions',
  requirePermission(PERMISSIONS.STAFF_GRANT),
  updateMemberPermissionsValidation,
  manageTeamController.updateMemberPermissions
);

// Áp dụng gói quyền gợi ý nguyên tử
router.post(
  '/team/:userId/apply-preset',
  requirePermission(PERMISSIONS.STAFF_GRANT),
  applyPresetValidation,
  manageTeamController.applyPreset
);

module.exports = router;
