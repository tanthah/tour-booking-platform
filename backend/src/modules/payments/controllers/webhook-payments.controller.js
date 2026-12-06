const paymentService = require('../services/payment.service');

/**
 * POST /api/payments/zalopay/callback | /api/v1/webhooks/zalopay
 * ZaloPay Server gọi webhook IPN (công khai, không dùng JWT auth — xác thực bằng HMAC-SHA256)
 * Bắt buộc trả HTTP 200 kèm JSON đúng chuẩn { return_code, return_message } cho ZaloPay
 */
const handleZaloPayCallback = async (req, res) => {
  try {
    const result = await paymentService.handleZaloPayCallback(req.body);
    return res.status(200).json(result);
  } catch (error) {
    return res.status(200).json({ return_code: 0, return_message: error.message });
  }
};

module.exports = {
  handleZaloPayCallback,
};
