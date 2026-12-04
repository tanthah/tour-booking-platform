const express = require('express');
const router = express.Router();
const departureController = require('./tourDeparture.controller');
const { authenticate } = require('../../common/middlewares/auth.middleware');
const requirePermission = require('../../common/middlewares/permission.middleware');
const validate = require('../../common/middlewares/validate.middleware');
const { PERMISSIONS } = require('../../common/constants/permission-keys');
const {
  updateDepartureValidation,
  changeDepartureStatusValidation,
  departureIdValidation,
} = require('./tourDeparture.validation');

// ============ PUBLIC ROUTES ============

// Lấy chi tiết đợt khởi hành theo ID
router.get('/:id', departureIdValidation, validate, departureController.getDepartureById);

// ============ PROTECTED ROUTES — Quản lý đợt khởi hành ============

// Lấy lịch sử thay đổi của đợt khởi hành
router.get('/:id/change-logs', authenticate, requirePermission(PERMISSIONS.SCHEDULE_VIEW), departureIdValidation, validate, departureController.getChangeLogs);

// Cập nhật đợt khởi hành
router.patch('/:id', authenticate, requirePermission(PERMISSIONS.SCHEDULE_UPDATE), updateDepartureValidation, validate, departureController.updateDeparture);

// Đổi trạng thái đợt khởi hành
router.patch('/:id/status', authenticate, requirePermission(PERMISSIONS.SCHEDULE_UPDATE), changeDepartureStatusValidation, validate, departureController.changeDepartureStatus);

// Xóa mềm đợt khởi hành
router.delete('/:id', authenticate, requirePermission(PERMISSIONS.SCHEDULE_DELETE), departureIdValidation, validate, departureController.deleteDeparture);

module.exports = router;
