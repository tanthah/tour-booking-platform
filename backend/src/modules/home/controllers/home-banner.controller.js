const homeBannerService = require('../services/home-banner.service');
const asyncHandler = require('../../../common/utils/async-handler');
const ApiResponse = require('../../../common/utils/api-response');

const getPublicBanners = asyncHandler(async (req, res) => {
  const banners = await homeBannerService.getPublicBanners();
  return ApiResponse.success(res, 200, 'Lấy danh sách banner trang chủ thành công', banners);
});

const getAllBanners = asyncHandler(async (req, res) => {
  const banners = await homeBannerService.getAllBanners();
  return ApiResponse.success(res, 200, 'Lấy danh sách banner quản trị thành công', banners);
});

const createBanner = asyncHandler(async (req, res) => {
  const banner = await homeBannerService.createBanner(req.body);
  return ApiResponse.success(res, 201, 'Thêm banner thành công', banner);
});

const updateBanner = asyncHandler(async (req, res) => {
  const banner = await homeBannerService.updateBanner(req.params.id, req.body);
  return ApiResponse.success(res, 200, 'Cập nhật banner thành công', banner);
});

const deleteBanner = asyncHandler(async (req, res) => {
  await homeBannerService.deleteBanner(req.params.id);
  return ApiResponse.success(res, 200, 'Xóa banner thành công', null);
});

module.exports = {
  getPublicBanners,
  getAllBanners,
  createBanner,
  updateBanner,
  deleteBanner,
};
