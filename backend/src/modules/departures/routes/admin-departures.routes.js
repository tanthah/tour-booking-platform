const express = require('express');
const adminDeparturesController = require('../controllers/admin-departures.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const {
  createDepartureValidation,
  updateDepartureValidation,
  changeDepartureStatusValidation,
  departureIdValidation,
  listDeparturesValidation,
} = require('../validations/departures.validation');

// Router cho prefix /api/departures & /api/v1/admin/departures (bảo vệ Default-Deny 2 lớp trên từng endpoint)
const router = express.Router();

// Lấy lịch sử thay đổi của đợt khởi hành
router.get(
  '/:id/change-logs',
  authenticate,
  requireStaffOrAdmin,
  requirePermission(PERMISSIONS.SCHEDULE_VIEW),
  departureIdValidation,
  validate,
  adminDeparturesController.getChangeLogs
);

// Cập nhật đợt khởi hành
router.patch(
  '/:id',
  authenticate,
  requireStaffOrAdmin,
  requirePermission(PERMISSIONS.SCHEDULE_UPDATE),
  updateDepartureValidation,
  validate,
  adminDeparturesController.updateDeparture
);

// Đổi trạng thái đợt khởi hành
router.patch(
  '/:id/status',
  authenticate,
  requireStaffOrAdmin,
  requirePermission(PERMISSIONS.SCHEDULE_UPDATE),
  changeDepartureStatusValidation,
  validate,
  adminDeparturesController.changeDepartureStatus
);

// Xóa mềm đợt khởi hành
router.delete(
  '/:id',
  authenticate,
  requireStaffOrAdmin,
  requirePermission(PERMISSIONS.SCHEDULE_DELETE),
  departureIdValidation,
  validate,
  adminDeparturesController.deleteDeparture
);

// Router lồng giữ nguyên mount tương thích ngược: GET & POST /api/tours/:productId/departures
// Lưu ý: gắn middleware trực tiếp trên từng route để không chặn các route public khác của /api/tours
const tourNestedRouter = express.Router();

tourNestedRouter.get(
  '/:productId/departures',
  authenticate,
  requireStaffOrAdmin,
  requirePermission(PERMISSIONS.SCHEDULE_VIEW),
  listDeparturesValidation,
  validate,
  adminDeparturesController.getAllDepartures
);

tourNestedRouter.post(
  '/:productId/departures',
  authenticate,
  requireStaffOrAdmin,
  requirePermission(PERMISSIONS.SCHEDULE_CREATE),
  createDepartureValidation,
  validate,
  adminDeparturesController.createDeparture
);

router.tourNestedRouter = tourNestedRouter;

module.exports = router;
