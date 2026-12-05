const departureService = require('../services/departure.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');

/**
 * Controller: Tạo đợt khởi hành cho Tour (ADMIN / STAFF)
 * HTTP Method: POST /api/tours/:productId/departures
 */
const createDeparture = asyncHandler(async (req, res) => {
  const departure = await departureService.createDeparture(req.params.productId, req.body);
  ApiResponse.success(res, 201, 'Tạo đợt khởi hành thành công', departure);
});

/**
 * Controller: Lấy danh sách đợt khởi hành (ADMIN — mọi trạng thái, phân trang)
 * HTTP Method: GET /api/tours/:productId/departures
 */
const getAllDepartures = asyncHandler(async (req, res) => {
  const result = await departureService.getAllDepartures(req.params.productId, req.query);
  ApiResponse.success(res, 200, 'Lấy danh sách đợt khởi hành thành công', result);
});

/**
 * Controller: Cập nhật đợt khởi hành (ADMIN / STAFF)
 * HTTP Method: PATCH /api/departures/:id
 */
const updateDeparture = asyncHandler(async (req, res) => {
  const departure = await departureService.updateDeparture(req.params.id, req.body, req.user);
  ApiResponse.success(res, 200, 'Cập nhật đợt khởi hành thành công', departure);
});

/**
 * Controller: Lấy lịch sử thay đổi của đợt khởi hành (ADMIN / STAFF)
 * HTTP Method: GET /api/departures/:id/change-logs
 */
const getChangeLogs = asyncHandler(async (req, res) => {
  const logs = await departureService.getChangeLogs(req.params.id);
  ApiResponse.success(res, 200, 'Lấy lịch sử thay đổi đợt khởi hành thành công', logs);
});

/**
 * Controller: Đổi trạng thái đợt khởi hành (ADMIN / STAFF)
 * HTTP Method: PATCH /api/departures/:id/status
 */
const changeDepartureStatus = asyncHandler(async (req, res) => {
  const departure = await departureService.changeStatus(req.params.id, req.body.status);
  ApiResponse.success(res, 200, 'Đổi trạng thái đợt khởi hành thành công', departure);
});

/**
 * Controller: Xóa mềm đợt khởi hành (ADMIN / STAFF)
 * HTTP Method: DELETE /api/departures/:id
 */
const deleteDeparture = asyncHandler(async (req, res) => {
  const result = await departureService.softDeleteDeparture(req.params.id);
  ApiResponse.success(res, 200, result.message, null);
});

module.exports = {
  createDeparture,
  getAllDepartures,
  updateDeparture,
  getChangeLogs,
  changeDepartureStatus,
  deleteDeparture,
};
