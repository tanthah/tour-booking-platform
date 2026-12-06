const departureService = require('../services/departure.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');

/**
 * Controller: Lấy danh sách đợt khởi hành công khai (OPEN & FULL) của 1 Tour
 * HTTP Method: GET /api/tours/:productId/departures/public
 */
const getPublicDepartures = asyncHandler(async (req, res) => {
  const departures = await departureService.getPublicDepartures(req.params.productId);
  ApiResponse.success(res, 200, 'Lấy danh sách đợt khởi hành thành công', departures);
});

/**
 * Controller: Lấy chi tiết đợt khởi hành theo ID
 * HTTP Method: GET /api/departures/:id
 */
const getDepartureById = asyncHandler(async (req, res) => {
  const departure = await departureService.getDepartureById(req.params.id);
  ApiResponse.success(res, 200, 'Lấy chi tiết đợt khởi hành thành công', departure);
});

module.exports = {
  getPublicDepartures,
  getDepartureById,
};
