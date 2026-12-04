const express = require('express');
const router = express.Router();
const departmentController = require('../controllers/department.controller');
const { authenticate } = require('../middlewares/authenticate');
const requirePermission = require('../middlewares/requirePermission');
const { PERMISSIONS } = require('../constants/permissionCodes');

router.get(
  '/',
  authenticate,
  requirePermission([PERMISSIONS.DEPARTMENT_VIEW, PERMISSIONS.STAFF_VIEW, PERMISSIONS.ROLE_MANAGE]),
  departmentController.getPermissionCatalog
);

module.exports = router;
