const express = require('express');
const router = express.Router();
const customerToursController = require('../controllers/customer-tours.controller');
const departureController = require('../../tour/tourDeparture.controller');
const validate = require('../../../common/middlewares/validate.middleware');
const {
  tourIdValidation,
  similarToursValidation,
  listToursValidation,
} = require('../validations/tours.validation');
const { listDeparturesValidation } = require('../../tour/tourDeparture.validation');

// Lấy danh sách Tour đang ACTIVE (phân trang, lọc, tìm kiếm, sắp xếp)
router.get('/public', listToursValidation, validate, customerToursController.getPublishedTours);

// Lấy danh sách Tour tương tự cùng danh mục / khoảng giá (Q4e)
router.get('/public/:id/similar', similarToursValidation, validate, customerToursController.getSimilarTours);

// Lấy chi tiết 1 Tour đang ACTIVE theo ID
router.get('/public/:id', tourIdValidation, validate, customerToursController.getPublishedTourDetail);

// Lấy danh sách đợt khởi hành đang OPEN của 1 Tour (Public — tách sang departures ở Phase 13)
router.get('/:productId/departures/public', listDeparturesValidation, validate, departureController.getPublicDepartures);

module.exports = router;
