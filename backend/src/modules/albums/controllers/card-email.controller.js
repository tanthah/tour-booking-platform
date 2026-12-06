const asyncHandler = require('../../../common/utils/async-handler');
const ApiResponse = require('../../../common/utils/api-response');
const cardEmailService = require('../services/card-email.service');

const resendCardEmail = asyncHandler(async (req, res) => {
  const result = await cardEmailService.resendEmail(req.params.cardId, req.user);
  return ApiResponse.success(res, 200, 'Gửi lại email thông báo thành công', result);
});

const getCardEmailLogs = asyncHandler(async (req, res) => {
  const logs = await cardEmailService.getCardEmailLogs(req.params.cardId);
  return ApiResponse.success(res, 200, 'Lấy lịch sử gửi email thành công', logs);
});

module.exports = {
  resendCardEmail,
  getCardEmailLogs,
};
