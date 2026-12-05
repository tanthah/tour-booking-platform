const express = require('express');
const router = express.Router();
const departmentController = require('../controllers/department.controller');
const { authenticate } = require('../middlewares/authenticate');
const requirePermission = require('../middlewares/requirePermission');
const { PERMISSIONS } = require('../constants/permissionCodes');
const {
  idParamValidation,
  createDepartmentValidation,
  updateDepartmentValidation,
  updateDepartmentStatusValidation,
  updateDepartmentPermissionsValidation,
  updateDepartmentPresetsValidation,
  setDepartmentHeadValidation,
} = require('../validations/authorization.validation');

router.use(authenticate);

router.get('/', requirePermission(PERMISSIONS.DEPARTMENT_VIEW), departmentController.listDepartments);
router.post(
  '/',
  requirePermission(PERMISSIONS.DEPARTMENT_MANAGE),
  createDepartmentValidation,
  departmentController.createDepartment
);
router.get(
  '/:id',
  requirePermission(PERMISSIONS.DEPARTMENT_VIEW),
  idParamValidation,
  departmentController.getDepartmentById
);
router.put(
  '/:id',
  requirePermission(PERMISSIONS.DEPARTMENT_MANAGE),
  updateDepartmentValidation,
  departmentController.updateDepartment
);
router.patch(
  '/:id/status',
  requirePermission(PERMISSIONS.DEPARTMENT_MANAGE),
  updateDepartmentStatusValidation,
  departmentController.changeDepartmentStatus
);
router.delete(
  '/:id',
  requirePermission(PERMISSIONS.DEPARTMENT_MANAGE),
  idParamValidation,
  departmentController.softDeleteDepartment
);
router.put(
  '/:id/permissions',
  requirePermission(PERMISSIONS.DEPARTMENT_MANAGE),
  updateDepartmentPermissionsValidation,
  departmentController.updateDepartmentPermissions
);
router.put(
  '/:id/presets',
  requirePermission(PERMISSIONS.DEPARTMENT_MANAGE),
  updateDepartmentPresetsValidation,
  departmentController.updateDepartmentPresets
);
router.put(
  '/:id/head',
  requirePermission(PERMISSIONS.DEPARTMENT_MANAGE),
  setDepartmentHeadValidation,
  departmentController.setDepartmentHead
);

module.exports = router;
