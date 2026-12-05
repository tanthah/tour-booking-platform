const express = require('express');
const router = express.Router();
const adminToursController = require('../controllers/admin-tours.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const {
  createTourValidation,
  updateTourValidation,
  changeStatusValidation,
  tourIdValidation,
  listToursValidation,
} = require('../validations/tours.validation');

// Bảo vệ phân quyền 2 lớp (Default-Deny) cho toàn bộ route quản trị Tour
router.use(authenticate, requireStaffOrAdmin);

// Quản lý Tour
router.get('/', requirePermission(PERMISSIONS.TOUR_VIEW), listToursValidation, validate, adminToursController.getAllTours);
router.post('/', requirePermission(PERMISSIONS.TOUR_CREATE), createTourValidation, validate, adminToursController.createTour);
router.get('/:id', requirePermission(PERMISSIONS.TOUR_VIEW), tourIdValidation, validate, adminToursController.getTourById);
router.patch('/:id', requirePermission(PERMISSIONS.TOUR_UPDATE), updateTourValidation, validate, adminToursController.updateTour);
router.patch('/:id/status', requirePermission(PERMISSIONS.TOUR_UPDATE), changeStatusValidation, validate, adminToursController.changeStatus);
router.delete('/:id', requirePermission(PERMISSIONS.TOUR_DELETE), tourIdValidation, validate, adminToursController.deleteTour);

module.exports = router;
