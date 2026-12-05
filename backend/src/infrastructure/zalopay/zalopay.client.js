const {
  generateCreateOrderMac,
  generateQueryOrderMac,
  generateRefundMac,
} = require('./zalopay-signature.util');
const { getZaloPayConfig } = require('../../config/zalopay.config');

/**
 * Đọc cấu hình ZaloPay bắt buộc từ biến môi trường (CRIT-05: không hardcode secret/URL mẫu)
 */
const getConfig = ({ requireCallback = false } = {}) => {
  const config = getZaloPayConfig();
  const missing = [];

  if (!config.app_id) missing.push('ZALOPAY_APP_ID');
  if (!config.key1) missing.push('ZALOPAY_KEY1');
  if (!config.key2) missing.push('ZALOPAY_KEY2');
  if (requireCallback && !config.callbackUrl) missing.push('ZALOPAY_CALLBACK_URL');
  if (requireCallback && !config.frontendUrl) missing.push('FRONTEND_URL');

  if (missing.length > 0) {
    const err = new Error(
      `Thiếu cấu hình biến môi trường ZaloPay bắt buộc: ${missing.join(', ')}.`
    );
    err.statusCode = 500;
    throw err;
  }

  return config;
};

function getYYMMDD() {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yy}${mm}${dd}`;
}

/**
 * Gọi ZaloPay API v2 tạo giao dịch thanh toán
 */
async function createZaloPayTransaction({ orderId, orderCode, customerId, amount, paymentType }) {
  const config = getConfig({ requireCallback: true });
  const transID = Math.floor(100000 + Math.random() * 900000);
  const app_trans_id = `${getYYMMDD()}_${transID}`;
  const app_time = Date.now();
  const app_user = customerId.toString();

  const embed_data = JSON.stringify({
    redirecturl: `${config.frontendUrl}/don-hang/${orderId}`,
    orderId: orderId.toString(),
    orderCode: orderCode || '',
  });

  const item = JSON.stringify([
    {
      orderId: orderId.toString(),
      orderCode: orderCode || '',
      type: paymentType,
    },
  ]);

  const orderPayload = {
    app_id: parseInt(config.app_id, 10),
    app_trans_id,
    app_user,
    app_time,
    item,
    embed_data,
    amount: parseInt(amount, 10),
    description: `Thanh toán tour du lịch - Đơn hàng #${orderCode || orderId}`,
    bank_code: 'zalopayapp',
    callback_url: config.callbackUrl,
  };

  orderPayload.mac = generateCreateOrderMac(orderPayload, config.key1);

  try {
    const response = await fetch(config.createEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams(orderPayload),
    });

    const data = await response.json();
    return {
      app_trans_id,
      ...data,
    };
  } catch (error) {
    const err = new Error(`Lỗi kết nối ZaloPay Gateway: ${error.message}`);
    err.statusCode = 502;
    throw err;
  }
}

/**
 * Gọi ZaloPay API v2 truy vấn trạng thái đơn hàng
 */
async function queryZaloPayTransaction(app_trans_id) {
  const config = getConfig();
  const queryPayload = {
    app_id: parseInt(config.app_id, 10),
    app_trans_id,
  };

  queryPayload.mac = generateQueryOrderMac(queryPayload, config.key1);

  try {
    const response = await fetch(config.queryEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams(queryPayload),
    });

    return await response.json();
  } catch (error) {
    const err = new Error(`Lỗi truy vấn trạng thái ZaloPay: ${error.message}`);
    err.statusCode = 502;
    throw err;
  }
}

/**
 * Gọi ZaloPay API v2 hoàn tiền giao dịch
 */
async function refundZaloPayTransaction({ m_refund_id, zp_trans_id, amount, description }) {
  const config = getConfig();
  const timestamp = Date.now();

  const refundPayload = {
    app_id: parseInt(config.app_id, 10),
    m_refund_id,
    zp_trans_id,
    amount: parseInt(amount, 10),
    timestamp,
    description: description || 'Hoàn tiền tour du lịch',
  };

  refundPayload.mac = generateRefundMac(refundPayload, config.key1);

  try {
    const response = await fetch(config.refundEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams(refundPayload),
    });

    return await response.json();
  } catch (error) {
    const err = new Error(`Lỗi gọi ZaloPay Refund API: ${error.message}`);
    err.statusCode = 502;
    throw err;
  }
}

module.exports = {
  createZaloPayTransaction,
  queryZaloPayTransaction,
  refundZaloPayTransaction,
  getYYMMDD,
  getConfig,
};
