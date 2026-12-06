const express = require('express');
const router = express.Router();
const adminStaffController = require('../controllers/admin-staff.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const {
  idParamValidation,
  createStaffByAdminValidation,
  assignDepartmentValidation,
  changeStatusValidation,
  setAdminOverridesValidation,
} = require('../validations/staff.validation');

router.use(authenticate, requireStaffOrAdmin);

router.get('/', requirePermission(PERMISSIONS.USER_VIEW), adminStaffController.listStaff);
router.post(
  '/',
  requirePermission(PERMISSIONS.USER_MANAGE),
  createStaffByAdminValidation,
  adminStaffController.createStaff
);
router.patch(
  '/:id/assignment',
  requirePermission(PERMISSIONS.DEPARTMENT_MANAGE),
  assignDepartmentValidation,
  adminStaffController.assignDepartment
);
router.patch(
  '/:id/status',
  requirePermission(PERMISSIONS.USER_MANAGE),
  changeStatusValidation,
  adminStaffController.changeStatus
);
router.get(
  '/:id/permissions',
  requirePermission(PERMISSIONS.USER_VIEW),
  idParamValidation,
  adminStaffController.getStaffPermissions
);
router.put(
  '/:id/permission-overrides',
  requirePermission(PERMISSIONS.DEPARTMENT_MANAGE),
  setAdminOverridesValidation,
  adminStaffController.setAdminOverrides
);

module.exports = router;
