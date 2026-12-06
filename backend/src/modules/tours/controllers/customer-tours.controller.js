const tourQueryService = require('../services/tour-query.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');

/**
 * GET /api/tours/public
 * Lấy danh sách Tour đang ACTIVE (phân trang, lọc ngày khởi hành/giá, tìm kiếm, sắp xếp)
 */
const getPublishedTours = asyncHandler(async (req, res) => {
  const result = await tourQueryService.getPublishedTours(req.query);
  ApiResponse.success(res, 200, 'Lấy danh sách Tour thành công', result);
});

/**
 * GET /api/tours/public/:id
 * Lấy chi tiết 1 Tour đang ACTIVE theo ID
 */
const getPublishedTourDetail = asyncHandler(async (req, res) => {
  const tour = await tourQueryService.getPublishedTourById(req.params.id);
  ApiResponse.success(res, 200, 'Lấy chi tiết Tour thành công', tour);
});

/**
 * GET /api/tours/public/:id/similar (Q4e — I.2 #8)
 * Lấy danh sách Tour tương tự cùng danh mục / khoảng giá
 */
const getSimilarTours = asyncHandler(async (req, res) => {
  const tours = await tourQueryService.getSimilarTours(req.params.id, req.query.limit);
  ApiResponse.success(res, 200, 'Lấy danh sách Tour tương tự thành công', { tours });
});

module.exports = {
  getPublishedTours,
  getPublishedTourDetail,
  getSimilarTours,
};
