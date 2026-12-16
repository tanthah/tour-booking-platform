const pageBannerService = require('../services/page-banner.service');
const asyncHandler = require('../../../common/utils/async-handler');
const ApiResponse = require('../../../common/utils/api-response');

const getPublicPageBanner = asyncHandler(async (req, res) => {
  const banner = await pageBannerService.getPublicPageBanner(req.params.pageKey);
  return ApiResponse.success(res, 200, 'Lấy banner trang thành công', banner);
});

const getAllPageBanners = asyncHandler(async (req, res) => {
  const banners = await pageBannerService.getAllPageBanners();
  return ApiResponse.success(res, 200, 'Lấy danh sách banner các trang thành công', banners);
});

const upsertPageBanner = asyncHandler(async (req, res) => {
  const banner = await pageBannerService.upsertPageBanner(req.params.pageKey, req.body);
  return ApiResponse.success(res, 200, 'Lưu banner trang thành công', banner);
});

const deletePageBanner = asyncHandler(async (req, res) => {
  await pageBannerService.deletePageBanner(req.params.pageKey);
  return ApiResponse.success(res, 200, 'Xóa banner trang thành công', null);
});

module.exports = {
  getPublicPageBanner,
  getAllPageBanners,
  upsertPageBanner,
  deletePageBanner,
};
