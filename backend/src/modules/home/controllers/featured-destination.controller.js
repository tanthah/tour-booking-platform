const featuredDestinationService = require('../services/featured-destination.service');
const asyncHandler = require('../../../common/utils/async-handler');
const ApiResponse = require('../../../common/utils/api-response');

const getPublicDestinations = asyncHandler(async (req, res) => {
  const destinations = await featuredDestinationService.getPublicDestinations();
  return ApiResponse.success(res, 200, 'Lấy danh sách điểm đến nổi bật thành công', destinations);
});

const getSourceOptions = asyncHandler(async (req, res) => {
  const options = await featuredDestinationService.getSourceOptions();
  return ApiResponse.success(res, 200, 'Lấy danh sách nguồn điểm đến & danh mục thành công', options);
});

const getAllDestinations = asyncHandler(async (req, res) => {
  const destinations = await featuredDestinationService.getAllDestinations();
  return ApiResponse.success(res, 200, 'Lấy danh sách điểm đến quản trị thành công', destinations);
});

const createDestination = asyncHandler(async (req, res) => {
  const destination = await featuredDestinationService.createDestination(req.body);
  return ApiResponse.success(res, 201, 'Thêm mục điểm đến thành công', destination);
});

const updateDestination = asyncHandler(async (req, res) => {
  const destination = await featuredDestinationService.updateDestination(req.params.id, req.body);
  return ApiResponse.success(res, 200, 'Cập nhật mục điểm đến thành công', destination);
});

const deleteDestination = asyncHandler(async (req, res) => {
  await featuredDestinationService.deleteDestination(req.params.id);
  return ApiResponse.success(res, 200, 'Xóa mục điểm đến thành công', null);
});

module.exports = {
  getPublicDestinations,
  getSourceOptions,
  getAllDestinations,
  createDestination,
  updateDestination,
  deleteDestination,
};
