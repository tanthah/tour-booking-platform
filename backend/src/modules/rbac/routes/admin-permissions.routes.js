const express = require('express');
const router = express.Router();
const departmentController = require('../controllers/department.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');

router.get(
  '/',
  authenticate,
  requireStaffOrAdmin,
  requirePermission([PERMISSIONS.DEPARTMENT_VIEW, PERMISSIONS.STAFF_VIEW, PERMISSIONS.ROLE_MANAGE]),
  departmentController.getPermissionCatalog
);

module.exports = router;
