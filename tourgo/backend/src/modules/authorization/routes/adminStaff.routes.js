const express = require('express');
const router = express.Router();
const staffAccountController = require('../controllers/staffAccount.controller');
const { authenticate } = require('../middlewares/authenticate');
const requirePermission = require('../middlewares/requirePermission');
const { PERMISSIONS } = require('../constants/permissionCodes');
const {
  idParamValidation,
  createStaffByAdminValidation,
  assignDepartmentValidation,
  changeStatusValidation,
  setAdminOverridesValidation,
} = require('../validations/authorization.validation');

router.use(authenticate);

router.get('/', requirePermission(PERMISSIONS.USER_VIEW), staffAccountController.listStaff);
router.post(
  '/',
  requirePermission(PERMISSIONS.USER_MANAGE),
  createStaffByAdminValidation,
  staffAccountController.createStaff
);
router.patch(
  '/:id/assignment',
  requirePermission(PERMISSIONS.DEPARTMENT_MANAGE),
  assignDepartmentValidation,
  staffAccountController.assignDepartment
);
router.patch(
  '/:id/status',
  requirePermission(PERMISSIONS.USER_MANAGE),
  changeStatusValidation,
  staffAccountController.changeStatus
);
router.get(
  '/:id/permissions',
  requirePermission(PERMISSIONS.USER_VIEW),
  idParamValidation,
  staffAccountController.getStaffPermissions
);
router.put(
  '/:id/permission-overrides',
  requirePermission(PERMISSIONS.DEPARTMENT_MANAGE),
  setAdminOverridesValidation,
  staffAccountController.setAdminOverrides
);

module.exports = router;
