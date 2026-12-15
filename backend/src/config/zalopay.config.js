// Đảm bảo biến môi trường đã được nạp trước khi đọc cấu hình ZaloPay
const { FRONTEND_URL } = require('./app.config');

const DEFAULT_ENDPOINTS = Object.freeze({
  CREATE: 'https://sb-openapi.zalopay.vn/v2/create',
  QUERY: 'https://sb-openapi.zalopay.vn/v2/query',
  REFUND: 'https://sb-openapi.zalopay.vn/v2/refund',
  QUERY_REFUND: 'https://sb-openapi.zalopay.vn/v2/query_refund',
  SANDBOX_TPE_REFUND: 'https://sandbox.zalopay.com.vn/v001/tpe/partialrefund',
  SANDBOX_TPE_QUERY_REFUND: 'https://sandbox.zalopay.com.vn/v001/tpe/getpartialrefundstatus',
});

/**
 * Đọc cấu hình ZaloPay trực tiếp từ biến môi trường (KHÔNG hardcode secret fallback).
 */
const getZaloPayConfig = () => ({
  app_id: process.env.ZALOPAY_APP_ID || '',
  key1: process.env.ZALOPAY_KEY1 || '',
  key2: process.env.ZALOPAY_KEY2 || '',
  createEndpoint: process.env.ZALOPAY_CREATE_ENDPOINT || DEFAULT_ENDPOINTS.CREATE,
  queryEndpoint: process.env.ZALOPAY_QUERY_ENDPOINT || DEFAULT_ENDPOINTS.QUERY,
  refundEndpoint: process.env.ZALOPAY_REFUND_ENDPOINT || DEFAULT_ENDPOINTS.REFUND,
  queryRefundEndpoint:
    process.env.ZALOPAY_QUERY_REFUND_ENDPOINT || DEFAULT_ENDPOINTS.QUERY_REFUND,
  sandboxTpeRefundEndpoint:
    process.env.ZALOPAY_SANDBOX_TPE_REFUND_ENDPOINT || DEFAULT_ENDPOINTS.SANDBOX_TPE_REFUND,
  sandboxTpeQueryRefundEndpoint:
    process.env.ZALOPAY_SANDBOX_TPE_QUERY_REFUND_ENDPOINT ||
    DEFAULT_ENDPOINTS.SANDBOX_TPE_QUERY_REFUND,
  callbackUrl: process.env.ZALOPAY_CALLBACK_URL || '',
  frontendUrl: process.env.FRONTEND_URL || FRONTEND_URL || '',
});

module.exports = {
  DEFAULT_ENDPOINTS,
  getZaloPayConfig,
  ZALOPAY_APP_ID: process.env.ZALOPAY_APP_ID || '',
  ZALOPAY_KEY1: process.env.ZALOPAY_KEY1 || '',
  ZALOPAY_KEY2: process.env.ZALOPAY_KEY2 || '',
  ZALOPAY_CREATE_ENDPOINT: process.env.ZALOPAY_CREATE_ENDPOINT || DEFAULT_ENDPOINTS.CREATE,
  ZALOPAY_QUERY_ENDPOINT: process.env.ZALOPAY_QUERY_ENDPOINT || DEFAULT_ENDPOINTS.QUERY,
  ZALOPAY_REFUND_ENDPOINT: process.env.ZALOPAY_REFUND_ENDPOINT || DEFAULT_ENDPOINTS.REFUND,
  ZALOPAY_QUERY_REFUND_ENDPOINT:
    process.env.ZALOPAY_QUERY_REFUND_ENDPOINT || DEFAULT_ENDPOINTS.QUERY_REFUND,
  ZALOPAY_CALLBACK_URL: process.env.ZALOPAY_CALLBACK_URL || '',
};
