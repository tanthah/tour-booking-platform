const express = require('express');
const customerDeparturesController = require('../controllers/customer-departures.controller');
const validate = require('../../../common/middlewares/validate.middleware');
const {
  departureIdValidation,
  listDeparturesValidation,
} = require('../validations/departures.validation');

// Router cho prefix /api/departures & /api/v1/customer/departures
const router = express.Router();

// Lấy danh sách đợt khởi hành công khai của 1 Tour (alias theo /departures/tours/:productId/public)
router.get(
  '/tours/:productId/public',
  listDeparturesValidation,
  validate,
  customerDeparturesController.getPublicDepartures
);

// Lấy chi tiết đợt khởi hành theo ID
router.get('/:id', departureIdValidation, validate, customerDeparturesController.getDepartureById);

// Router lồng giữ nguyên mount tương thích ngược: GET /api/tours/:productId/departures/public
const tourNestedRouter = express.Router();
tourNestedRouter.get(
  '/:productId/departures/public',
  listDeparturesValidation,
  validate,
  customerDeparturesController.getPublicDepartures
);

router.tourNestedRouter = tourNestedRouter;

module.exports = router;
