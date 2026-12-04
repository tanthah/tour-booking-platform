const express = require('express');
const router = express.Router();
const tourController = require('./tour.controller');
const departureController = require('./tourDeparture.controller');
const { authenticate } = require('../../common/middlewares/auth.middleware');
const requirePermission = require('../../common/middlewares/permission.middleware');
const validate = require('../../common/middlewares/validate.middleware');
const { PERMISSIONS } = require('../../common/constants/permission-keys');
const {
  createTourValidation,
  updateTourValidation,
  changeStatusValidation,
  tourIdValidation,
  listToursValidation,
} = require('./tour.validation');
const {
  createDepartureValidation,
  listDeparturesValidation,
} = require('./tourDeparture.validation');

// ============ PUBLIC ROUTES — Khách hàng xem Tour ============

// Lấy danh sách Tour đang ACTIVE (phân trang, lọc, tìm kiếm)
router.get('/public', listToursValidation, validate, tourController.getPublishedTours);

// Lấy chi tiết 1 Tour đang ACTIVE theo ID
router.get('/public/:id', tourIdValidation, validate, tourController.getPublishedTourDetail);

// Lấy danh sách đợt khởi hành đang OPEN của 1 Tour (Public)
router.get('/:productId/departures/public', listDeparturesValidation, validate, departureController.getPublicDepartures);

// ============ PROTECTED ROUTES — Quản lý Tour ============

// Lấy danh sách tất cả Tour (mọi trạng thái)
router.get('/', authenticate, requirePermission(PERMISSIONS.TOUR_VIEW), listToursValidation, validate, tourController.getAllTours);

// Tạo Tour mới
router.post('/', authenticate, requirePermission(PERMISSIONS.TOUR_CREATE), createTourValidation, validate, tourController.createTour);

// Lấy chi tiết Tour theo ID (mọi trạng thái)
router.get('/:id', authenticate, requirePermission(PERMISSIONS.TOUR_VIEW), tourIdValidation, validate, tourController.getTourById);

// Cập nhật thông tin Tour
router.patch('/:id', authenticate, requirePermission(PERMISSIONS.TOUR_UPDATE), updateTourValidation, validate, tourController.updateTour);

// Đổi trạng thái Tour
router.patch('/:id/status', authenticate, requirePermission(PERMISSIONS.TOUR_UPDATE), changeStatusValidation, validate, tourController.changeStatus);

// Xóa mềm Tour
router.delete('/:id', authenticate, requirePermission(PERMISSIONS.TOUR_DELETE), tourIdValidation, validate, tourController.deleteTour);

// ============ PROTECTED ROUTES — Quản lý Đợt khởi hành ============

// Lấy danh sách đợt khởi hành của Tour (Admin — mọi trạng thái)
router.get('/:productId/departures', authenticate, requirePermission(PERMISSIONS.SCHEDULE_VIEW), listDeparturesValidation, validate, departureController.getAllDepartures);

// Tạo đợt khởi hành cho Tour
router.post('/:productId/departures', authenticate, requirePermission(PERMISSIONS.SCHEDULE_CREATE), createDepartureValidation, validate, departureController.createDeparture);

module.exports = router;
