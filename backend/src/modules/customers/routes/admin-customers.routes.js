const express = require('express');
const router = express.Router();
const adminCustomersController = require('../controllers/admin-customers.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const {
  customerIdParamValidation,
  changeCustomerStatusValidation,
} = require('../validations/customers.validation');

router.use(authenticate, requireStaffOrAdmin);

// Danh sách khách hàng
router.get(
  '/',
  requirePermission(PERMISSIONS.CUSTOMER_VIEW),
  adminCustomersController.listCustomers
);

// Chi tiết 1 khách hàng kèm lịch sử đặt tour & thanh toán
router.get(
  '/:id',
  requirePermission(PERMISSIONS.CUSTOMER_VIEW),
  customerIdParamValidation,
  validate,
  adminCustomersController.getCustomerDetail
);

// Khóa / mở khóa tài khoản khách hàng
router.patch(
  '/:id/status',
  requirePermission(PERMISSIONS.USER_MANAGE),
  changeCustomerStatusValidation,
  validate,
  adminCustomersController.changeCustomerStatus
);

module.exports = router;
