const ApiResponse = require('../../../common/utils/api-response');
const emailCampaignService = require('../services/email-campaign.service');
const newsletterService = require('../services/newsletter.service');

const getClientMeta = (req) => ({
  ip: req.ip || req.headers['x-forwarded-for'] || '',
  userAgent: req.get('user-agent') || '',
});

const previewRecipients = async (req, res, next) => {
  try {
    const data = await emailCampaignService.previewRecipients(req.body || {});
    return ApiResponse.success(res, 200, 'Xem trước danh sách người nhận thành công.', data);
  } catch (error) {
    next(error);
  }
};

const previewRender = async (req, res, next) => {
  try {
    const data = await emailCampaignService.previewRender(req.body || {});
    return ApiResponse.success(res, 200, 'Xem trước nội dung email thành công.', data);
  } catch (error) {
    next(error);
  }
};

const sendTest = async (req, res, next) => {
  try {
    const { ip, userAgent } = getClientMeta(req);
    const data = await emailCampaignService.sendTestEmail({
      actor: req.user,
      payload: req.body || {},
      ip,
      userAgent,
    });
    return ApiResponse.success(res, 200, `Đã gửi email thử nghiệm đến ${data.sentTo}.`, data);
  } catch (error) {
    next(error);
  }
};

const createCampaign = async (req, res, next) => {
  try {
    const { ip, userAgent } = getClientMeta(req);
    const data = await emailCampaignService.createCampaign({
      actor: req.user,
      payload: req.body || {},
      ip,
      userAgent,
    });
    const message = data.duplicate
      ? 'Chiến dịch đã được ghi nhận trước đó.'
      : 'Đã đưa chiến dịch email vào hàng đợi gửi.';
    return ApiResponse.success(res, data.duplicate ? 200 : 202, message, data);
  } catch (error) {
    next(error);
  }
};

const listCampaigns = async (req, res, next) => {
  try {
    const data = await emailCampaignService.listCampaigns({
      page: req.query.page,
      limit: req.query.limit,
      status: req.query.status,
      search: req.query.search,
    });
    return ApiResponse.success(res, 200, 'Lấy danh sách chiến dịch email thành công.', data);
  } catch (error) {
    next(error);
  }
};

const getCampaignDetail = async (req, res, next) => {
  try {
    const data = await emailCampaignService.getCampaignDetail({
      id: req.params.id,
      page: req.query.page,
      limit: req.query.limit,
      logStatus: req.query.status,
    });
    return ApiResponse.success(res, 200, 'Lấy chi tiết chiến dịch email thành công.', data);
  } catch (error) {
    next(error);
  }
};

const cancelCampaign = async (req, res, next) => {
  try {
    const { ip, userAgent } = getClientMeta(req);
    const data = await emailCampaignService.cancelCampaign({
      actor: req.user,
      id: req.params.id,
      reason: req.body?.reason,
      ip,
      userAgent,
    });
    return ApiResponse.success(res, 200, 'Đã hủy chiến dịch email.', data);
  } catch (error) {
    next(error);
  }
};

const listDeliveryLogs = async (req, res, next) => {
  try {
    const data = await emailCampaignService.listDeliveryLogs({
      page: req.query.page,
      limit: req.query.limit,
      mode: req.query.mode,
      status: req.query.status,
      search: req.query.search,
      fromDate: req.query.from_date || req.query.fromDate,
      toDate: req.query.to_date || req.query.toDate,
    });
    return ApiResponse.success(res, 200, 'Lấy nhật ký gửi email thành công.', data);
  } catch (error) {
    next(error);
  }
};

const getQuota = async (_req, res, next) => {
  try {
    const data = await emailCampaignService.getQuotaInfo();
    return ApiResponse.success(res, 200, 'Lấy thông tin hạn mức email thành công.', data);
  } catch (error) {
    next(error);
  }
};

const listSubscribers = async (req, res, next) => {
  try {
    const data = await newsletterService.listSubscribers({
      page: req.query.page,
      limit: req.query.limit,
      status: req.query.status,
      search: req.query.search,
    });
    return ApiResponse.success(res, 200, 'Lấy danh sách đăng ký nhận tin thành công.', data);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  previewRecipients,
  previewRender,
  sendTest,
  createCampaign,
  listCampaigns,
  getCampaignDetail,
  cancelCampaign,
  listDeliveryLogs,
  getQuota,
  listSubscribers,
};
