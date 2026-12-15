const ApiResponse = require('../../../common/utils/api-response');
const newsletterService = require('../services/newsletter.service');
const {
  escapeHtml,
} = require('../../../infrastructure/mailer/templates/email-layout.template');

const resolveRequestOrigin = (req) => {
  const host = req.get('host');
  if (!host) return '';
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  return `${String(proto).split(',')[0].trim()}://${host}`;
};

const subscribe = async (req, res, next) => {
  try {
    const data = await newsletterService.subscribe({
      email: req.body?.email,
      fullName: req.body?.fullName,
      source: req.body?.source || 'footer',
      baseUrl: resolveRequestOrigin(req),
    });

    if (data.alreadySubscribed) {
      return ApiResponse.success(
        res,
        200,
        'Email này đã đăng ký nhận bản tin khuyến mãi của TourGo trước đó.',
        data
      );
    }

    return ApiResponse.success(
      res,
      201,
      'Đăng ký nhận bản tin khuyến mãi TourGo thành công!',
      data
    );
  } catch (error) {
    next(error);
  }
};

const unsubscribe = async (req, res, next) => {
  try {
    const token = req.query?.token || req.body?.token || '';
    const data = await newsletterService.unsubscribeByToken(token);

    if (req.method === 'GET' && !req.xhr && req.accepts('html')) {
      return res.status(200).send(`<!doctype html>
<html lang="vi">
<head><meta charset="utf-8" /><title>Hủy đăng ký bản tin - TourGo</title></head>
<body style="font-family:Arial,sans-serif;background:#f8fafc;color:#1e293b;padding:40px 16px;">
  <div style="max-width:480px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:28px;text-align:center;">
    <h1 style="font-size:20px;margin:0 0 12px;color:#ea580c;">Đã hủy đăng ký bản tin</h1>
    <p style="font-size:14px;line-height:1.6;margin:0 0 16px;">Email <strong>${escapeHtml(data.email)}</strong> sẽ không còn nhận email quảng bá bản tin từ TourGo nữa.</p>
    <p style="font-size:13px;color:#64748b;margin:0;">Các email giao dịch quan trọng như xác nhận đơn đặt tour và mã OTP vẫn được gửi bình thường.</p>
  </div>
</body>
</html>`);
    }

    return ApiResponse.success(res, 200, 'Đã hủy đăng ký nhận bản tin thành công.', data);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  subscribe,
  unsubscribe,
};
