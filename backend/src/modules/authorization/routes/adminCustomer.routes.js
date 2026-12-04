const express = require('express');
const router = express.Router();
const staffAccountController = require('../controllers/staffAccount.controller');
const { authenticate } = require('../middlewares/authenticate');
const requirePermission = require('../middlewares/requirePermission');
const { PERMISSIONS } = require('../constants/permissionCodes');
const { idParamValidation, changeStatusValidation } = require('../validations/authorization.validation');

router.use(authenticate);

router.get('/', requirePermission(PERMISSIONS.CUSTOMER_VIEW), staffAccountController.listCustomers);
router.get(
  '/:id',
  requirePermission(PERMISSIONS.CUSTOMER_VIEW),
  idParamValidation,
  staffAccountController.getCustomerDetail
);
router.patch(
  '/:id/status',
  requirePermission(PERMISSIONS.USER_MANAGE),
  changeStatusValidation,
  staffAccountController.changeStatus
);

module.exports = router;
