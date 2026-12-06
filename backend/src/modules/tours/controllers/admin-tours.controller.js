const tourQueryService = require('../services/tour-query.service');
const tourManageService = require('../services/tour-manage.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');

const createTour = asyncHandler(async (req, res) => {
  const tour = await tourManageService.createTour(req.body);
  ApiResponse.success(res, 201, 'Tạo Tour thành công', tour);
});

const getAllTours = asyncHandler(async (req, res) => {
  const result = await tourQueryService.getAllTours(req.query);
  ApiResponse.success(res, 200, 'Lấy danh sách Tour thành công', result);
});

const getTourById = asyncHandler(async (req, res) => {
  const tour = await tourQueryService.getTourById(req.params.id);
  ApiResponse.success(res, 200, 'Lấy chi tiết Tour thành công', tour);
});

const updateTour = asyncHandler(async (req, res) => {
  const tour = await tourManageService.updateTour(req.params.id, req.body);
  ApiResponse.success(res, 200, 'Cập nhật Tour thành công', tour);
});

const changeStatus = asyncHandler(async (req, res) => {
  const tour = await tourManageService.changeStatus(req.params.id, req.body.status);
  ApiResponse.success(res, 200, 'Đổi trạng thái Tour thành công', tour);
});

const deleteTour = asyncHandler(async (req, res) => {
  const result = await tourManageService.softDeleteTour(req.params.id);
  ApiResponse.success(res, 200, result.message, null);
});

module.exports = {
  createTour,
  getAllTours,
  getTourById,
  updateTour,
  changeStatus,
  deleteTour,
};
