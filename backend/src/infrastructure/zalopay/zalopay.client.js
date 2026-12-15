const {
  generateCreateOrderMac,
  generateQueryOrderMac,
  generateRefundMac,
  generateQueryRefundMac,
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

/**
 * Lấy chuỗi ngày YYMMDD theo múi giờ Việt Nam (Asia/Ho_Chi_Minh, GMT+7)
 * Tránh lệch ngày khi server deploy chạy múi giờ UTC trong khung 00:00-06:59 giờ VN.
 */
function getYYMMDD(dateInput = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: '2-digit',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(dateInput);

  const yy = parts.find((p) => p.type === 'year')?.value || '00';
  const mm = parts.find((p) => p.type === 'month')?.value || '01';
  const dd = parts.find((p) => p.type === 'day')?.value || '01';
  return `${yy}${mm}${dd}`;
}

function isSandboxEndpoint(endpointUrl = '') {
  try {
    const host = new URL(endpointUrl).hostname.toLowerCase();
    return host === 'sb-openapi.zalopay.vn' || host === 'sandbox.zalopay.com.vn';
  } catch {
    return false;
  }
}

function isTpeV1RefundEndpoint(endpointUrl = '') {
  return String(endpointUrl).toLowerCase().includes('/v001/tpe/partialrefund');
}

function summarizeNonJsonBody(rawText = '') {
  const text = String(rawText || '').trim();
  if (!text) return 'Phản hồi rỗng từ ZaloPay Gateway';

  const titleMatch = text.match(/<title[^>]*>([^<]+)<\/title>/i);
  if (titleMatch && titleMatch[1]) {
    return titleMatch[1].replace(/\s+/g, ' ').trim();
  }

  const plain = text
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.slice(0, 160) || 'Phản hồi không phải JSON từ ZaloPay Gateway';
}

/**
 * Đọc và parse phản hồi ZaloPay an toàn (tránh crash "Unexpected token '<'" khi gateway trả HTML 403/404/502)
 */
async function parseZaloPayResponse(response) {
  const rawText = await response.text();
  try {
    const data = JSON.parse(rawText);
    return {
      isJson: true,
      ok: response.ok,
      status: response.status,
      data,
      rawText,
      summary: '',
    };
  } catch {
    return {
      isJson: false,
      ok: false,
      status: response.status,
      data: null,
      rawText,
      summary: summarizeNonJsonBody(rawText),
    };
  }
}

/**
 * Chuẩn hóa phản hồi Refund (từ cả OpenAPI v2 và Sandbox TPE v1) về 1 cấu trúc thống nhất
 * Lưu ý quy ước mã trạng thái:
 * - OpenAPI v2 (/v2/refund, /v2/query_refund): 1 = Thành công, 2 = Thất bại, 3 = Đang xử lý (PROCESSING)
 * - Sandbox TPE v1 (/v001/tpe/partialrefund, /v001/tpe/getpartialrefundstatus):
 *   1 = Thành công, 2 = Đang xử lý ("Giao dịch đang refund!"), <= 0 = Thất bại
 *   → Quy đổi returncode === 2 sang return_code = 3 (PROCESSING) cho kênh TPE v1 để thống nhất với v2.
 */
function normalizeRefundResponse(raw = {}, extras = {}) {
  const returnCodeRaw =
    raw.return_code !== undefined ? raw.return_code : raw.returncode;
  const parsedReturnCode =
    returnCodeRaw === undefined || returnCodeRaw === null || returnCodeRaw === ''
      ? NaN
      : Number(returnCodeRaw);
  const rawReturnCode = Number.isNaN(parsedReturnCode) ? null : parsedReturnCode;
  const gatewayChannel = extras.gateway_channel || '';
  const isSandboxTpeV1 =
    gatewayChannel === 'sandbox_tpe_v1' || gatewayChannel === 'sandbox_tpe_v1_query';
  const return_code = isSandboxTpeV1 && rawReturnCode === 2 ? 3 : rawReturnCode;
  const return_message = raw.return_message ?? raw.returnmessage ?? '';
  const sub_return_code =
    raw.sub_return_code !== undefined
      ? raw.sub_return_code
      : raw.subreturncode !== undefined
        ? raw.subreturncode
        : null;
  const sub_return_message =
    raw.sub_return_message ?? raw.subreturnmessage ?? '';

  const rawRefundId = raw.refund_id ?? raw.zp_refund_id ?? raw.refundid;
  const normalizedRefundId =
    rawRefundId !== undefined &&
    rawRefundId !== null &&
    String(rawRefundId) !== '' &&
    String(rawRefundId) !== '0'
      ? String(rawRefundId)
      : null;

  return {
    ...raw,
    return_code,
    raw_return_code: rawReturnCode,
    return_message,
    sub_return_code,
    sub_return_message,
    refund_id: normalizedRefundId,
    zp_refund_id: normalizedRefundId,
    ...extras,
  };
}

function buildNonJsonGatewayError(apiLabel, parsed) {
  const hint =
    parsed.status === 403
      ? ' (ZaloPay Gateway chặn quyền truy cập — kiểm tra IP Whitelist hoặc cấu hình endpoint)'
      : '';
  const err = new Error(
    `${apiLabel}: HTTP ${parsed.status} - ${parsed.summary}${hint}`
  );
  err.statusCode = 502;
  err.gatewayStatus = parsed.status;
  return err;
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
        Accept: 'application/json',
      },
      body: new URLSearchParams(orderPayload),
    });

    const parsed = await parseZaloPayResponse(response);
    if (!parsed.isJson) {
      throw buildNonJsonGatewayError('Lỗi kết nối ZaloPay Gateway', parsed);
    }

    return {
      app_trans_id,
      ...parsed.data,
    };
  } catch (error) {
    if (error.statusCode) throw error;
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
        Accept: 'application/json',
      },
      body: new URLSearchParams(queryPayload),
    });

    const parsed = await parseZaloPayResponse(response);
    if (!parsed.isJson) {
      throw buildNonJsonGatewayError('Lỗi truy vấn trạng thái ZaloPay', parsed);
    }

    return parsed.data;
  } catch (error) {
    if (error.statusCode) throw error;
    const err = new Error(`Lỗi truy vấn trạng thái ZaloPay: ${error.message}`);
    err.statusCode = 502;
    throw err;
  }
}

/**
 * Gọi cổng Sandbox TPE partialrefund (dùng chung app_id/key1/zp_trans_id Sandbox khi /v2/refund bị Nginx 403 IP Whitelist)
 */
async function callSandboxTpeRefund(config, { m_refund_id, zp_trans_id, amount, timestamp, description, mac }) {
  const tpePayload = new URLSearchParams({
    appid: String(parseInt(config.app_id, 10)),
    mrefundid: m_refund_id,
    zptransid: String(zp_trans_id),
    amount: String(amount),
    timestamp: String(timestamp),
    description,
    mac,
  });

  const response = await fetch(config.sandboxTpeRefundEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: tpePayload,
  });

  const parsed = await parseZaloPayResponse(response);
  if (!parsed.isJson) {
    throw buildNonJsonGatewayError('Lỗi gọi ZaloPay Sandbox TPE Refund API', parsed);
  }

  return normalizeRefundResponse(parsed.data, { gateway_channel: 'sandbox_tpe_v1' });
}

/**
 * Gọi ZaloPay API v2 hoàn tiền giao dịch
 * - Ưu tiên gọi chuẩn V2 (config.refundEndpoint) với chữ ký MAC đúng đặc tả V2.
 * - Nếu môi trường Sandbox (/v2/refund) bị Nginx chặn HTTP 403 (IP chưa whitelist),
 *   tự động fallback sang cổng Sandbox TPE chính thức của ZaloPay (partialrefund).
 */
async function refundZaloPayTransaction({ m_refund_id, zp_trans_id, amount, description }) {
  const config = getConfig();
  const timestamp = Date.now();
  const parsedAppId = parseInt(config.app_id, 10);
  const parsedAmount = Math.round(Number(amount));
  const safeZpTransId = String(zp_trans_id ?? '').trim();
  const safeDescription = String(description || 'Hoàn tiền tour du lịch')
    .trim()
    .slice(0, 256);

  const refundPayload = {
    app_id: parsedAppId,
    m_refund_id,
    zp_trans_id: safeZpTransId,
    amount: parsedAmount,
    timestamp,
    description: safeDescription,
  };

  refundPayload.mac = generateRefundMac(refundPayload, config.key1);

  try {
    // Nếu biến môi trường đã trỏ thẳng tới cổng TPE v1 Sandbox
    if (isTpeV1RefundEndpoint(config.refundEndpoint)) {
      return await callSandboxTpeRefund(
        { ...config, sandboxTpeRefundEndpoint: config.refundEndpoint },
        refundPayload
      );
    }

    const response = await fetch(config.refundEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(refundPayload),
    });

    const parsed = await parseZaloPayResponse(response);

    if (parsed.isJson) {
      return normalizeRefundResponse(parsed.data, { gateway_channel: 'openapi_v2' });
    }

    // Fallback hợp chuẩn trên môi trường Sandbox khi Nginx trả 403 Permission Denied cho IP động/deploy chưa whitelist
    if (
      parsed.status === 403 &&
      isSandboxEndpoint(config.refundEndpoint) &&
      config.sandboxTpeRefundEndpoint
    ) {
      return await callSandboxTpeRefund(config, refundPayload);
    }

    throw buildNonJsonGatewayError('Lỗi gọi ZaloPay Refund API', parsed);
  } catch (error) {
    if (error.statusCode) throw error;
    const err = new Error(`Lỗi gọi ZaloPay Refund API: ${error.message}`);
    err.statusCode = 502;
    throw err;
  }
}

/**
 * Gọi ZaloPay API v2 truy vấn trạng thái giao dịch hoàn tiền (/v2/query_refund)
 */
async function queryZaloPayRefundStatus(m_refund_id) {
  const config = getConfig();
  const timestamp = Date.now();
  const queryPayload = {
    app_id: parseInt(config.app_id, 10),
    m_refund_id,
    timestamp,
  };

  queryPayload.mac = generateQueryRefundMac(queryPayload, config.key1);

  try {
    const response = await fetch(config.queryRefundEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(queryPayload),
    });

    const parsed = await parseZaloPayResponse(response);
    if (parsed.isJson) {
      return normalizeRefundResponse(parsed.data, { gateway_channel: 'openapi_v2_query' });
    }

    if (
      parsed.status === 403 &&
      isSandboxEndpoint(config.queryRefundEndpoint) &&
      config.sandboxTpeQueryRefundEndpoint
    ) {
      const qs = new URLSearchParams({
        appid: String(queryPayload.app_id),
        mrefundid: m_refund_id,
        timestamp: String(timestamp),
        mac: queryPayload.mac,
      });
      const fallbackRes = await fetch(`${config.sandboxTpeQueryRefundEndpoint}?${qs}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      const fallbackParsed = await parseZaloPayResponse(fallbackRes);
      if (fallbackParsed.isJson) {
        return normalizeRefundResponse(fallbackParsed.data, {
          gateway_channel: 'sandbox_tpe_v1_query',
        });
      }
      throw buildNonJsonGatewayError('Lỗi truy vấn trạng thái hoàn tiền ZaloPay', fallbackParsed);
    }

    throw buildNonJsonGatewayError('Lỗi truy vấn trạng thái hoàn tiền ZaloPay', parsed);
  } catch (error) {
    if (error.statusCode) throw error;
    const err = new Error(`Lỗi truy vấn trạng thái hoàn tiền ZaloPay: ${error.message}`);
    err.statusCode = 502;
    throw err;
  }
}

module.exports = {
  createZaloPayTransaction,
  queryZaloPayTransaction,
  refundZaloPayTransaction,
  queryZaloPayRefundStatus,
  getYYMMDD,
  getConfig,
  parseZaloPayResponse,
  normalizeRefundResponse,
};
