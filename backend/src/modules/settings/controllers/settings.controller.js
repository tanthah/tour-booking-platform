const settingsService = require('../services/settings.service');
const asyncHandler = require('../../../common/utils/async-handler');
const ApiResponse = require('../../../common/utils/api-response');

/**
 * GET /api/settings/public — Lấy thông tin cài đặt chung (Header/Footer sử dụng)
 */
const getSettings = asyncHandler(async (req, res) => {
  const settings = await settingsService.getSettings();
  return ApiResponse.success(res, 200, 'Lấy cài đặt thành công', settings);
});

/**
 * PUT /api/settings — Cập nhật thông tin cài đặt chung (Admin)
 */
const updateSettings = asyncHandler(async (req, res) => {
  const settings = await settingsService.updateSettings(req.body);
  return ApiResponse.success(res, 200, 'Cập nhật cài đặt thành công', settings);
});

module.exports = {
  getSettings,
  updateSettings,
};
