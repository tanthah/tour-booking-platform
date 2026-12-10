const { Resend } = require('resend');
const { getMailConfig } = require('../../config/mail.config');

let resendClient = null;
let cachedApiKey = null;

const DEFAULT_TIMEOUT_MS = 15000;
const BATCH_TIMEOUT_MS = 25000;

const getResendClient = () => {
  const { apiKey } = getMailConfig();
  if (!apiKey) {
    throw new Error('Chưa cấu hình Resend API Key (MAIL_PASS).');
  }
  if (!resendClient || cachedApiKey !== apiKey) {
    resendClient = new Resend(apiKey);
    cachedApiKey = apiKey;
  }
  return resendClient;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const withTimeout = (promise, timeoutMs, label = 'Resend API') =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      const err = new Error(`${label} hết thời gian chờ (${timeoutMs}ms)`);
      err.code = 'ETIMEDOUT';
      err.statusCode = 504;
      reject(err);
    }, timeoutMs);
    if (typeof timer.unref === 'function') timer.unref();

    Promise.resolve(promise).then(
      (res) => {
        clearTimeout(timer);
        resolve(res);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });

/**
 * Phân loại lỗi Resend: `transient` (429, 5xx, timeout, mạng — có thể thử lại)
 * vs `permanent` (4xx dữ liệu / API key — không thử lại).
 */
const classifyResendError = (error) => {
  if (!error) return 'permanent';
  const status = Number(error.statusCode || error.status || 0);
  const name = String(error.name || '').toLowerCase();
  const code = String(error.code || '').toUpperCase();
  const msg = String(error.message || '').toLowerCase();

  if (
    status === 429 ||
    status >= 500 ||
    code === 'ETIMEDOUT' ||
    code === 'ECONNRESET' ||
    code === 'ENOTFOUND' ||
    code === 'EAI_AGAIN' ||
    name.includes('rate_limit') ||
    msg.includes('rate limit') ||
    msg.includes('timeout') ||
    msg.includes('hết thời gian chờ') ||
    msg.includes('network')
  ) {
    // Riêng vượt hạn mức ngày của Resend không nên retry lặp vô ích
    if (msg.includes('daily_quota_exceeded') || name === 'daily_quota_exceeded') {
      return 'permanent';
    }
    return 'transient';
  }
  return 'permanent';
};

const buildEmailPayload = (fromAddress, item) => {
  const payload = {
    from: item.from || fromAddress,
    to: item.to,
    subject: item.subject,
    html: item.html,
    replyTo: item.replyTo || fromAddress,
  };
  if (item.text) payload.text = item.text;
  if (item.headers && Object.keys(item.headers).length > 0) payload.headers = item.headers;
  if (Array.isArray(item.tags) && item.tags.length > 0) payload.tags = item.tags;
  return payload;
};

/**
 * Gửi 1 email qua Resend API (hỗ trợ text, replyTo, headers, tags, idempotencyKey, timeout & retry backoff).
 */
const sendRawEmail = async ({
  to,
  subject,
  html,
  text,
  replyTo,
  headers,
  tags,
  idempotencyKey,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  maxRetries = 2,
} = {}) => {
  const { fromAddress } = getMailConfig();
  if (!fromAddress) {
    const err = new Error('Chưa cấu hình địa chỉ gửi email (MAIL_FROM).');
    err.errorType = 'permanent';
    throw err;
  }

  const resend = getResendClient();
  const payload = buildEmailPayload(fromAddress, { to, subject, html, text, replyTo, headers, tags });
  const requestOptions = idempotencyKey ? { idempotencyKey: String(idempotencyKey) } : {};

  let attempt = 0;
  while (true) {
    try {
      const response = await withTimeout(
        resend.emails.send(payload, requestOptions),
        timeoutMs,
        'Resend emails.send'
      );

      if (response?.error) {
        const err = new Error(response.error.message || 'Gửi email qua Resend thất bại');
        err.statusCode = response.error.statusCode || response.error.status || 400;
        err.name = response.error.name || 'ResendError';
        err.errorType = classifyResendError(err);
        throw err;
      }

      const messageId = response?.data?.id || null;
      return { messageId, id: messageId, data: response?.data || null };
    } catch (error) {
      const errorType = error.errorType || classifyResendError(error);
      error.errorType = errorType;

      if (errorType === 'transient' && attempt < maxRetries) {
        attempt += 1;
        await sleep(400 * Math.pow(3, attempt - 1));
        continue;
      }

      console.error(`[Mailer] Send email error to ${to}: ${error.message}`);
      throw error;
    }
  }
};

/**
 * Gửi theo lô tối đa 100 email qua Resend Batch API (`resend.batch.send`, có hỗ trợ idempotencyKey & batchValidation).
 */
const sendBatchEmails = async (
  items = [],
  { idempotencyKey, batchValidation = 'permissive', timeoutMs = BATCH_TIMEOUT_MS, maxRetries = 1 } = {}
) => {
  if (!Array.isArray(items) || items.length === 0) {
    return { data: [], errors: [] };
  }

  const { fromAddress } = getMailConfig();
  if (!fromAddress) {
    const err = new Error('Chưa cấu hình địa chỉ gửi email (MAIL_FROM).');
    err.errorType = 'permanent';
    throw err;
  }

  const resend = getResendClient();
  const payloads = items.map((item) => buildEmailPayload(fromAddress, item));
  const requestOptions = {
    batchValidation,
    ...(idempotencyKey ? { idempotencyKey: String(idempotencyKey) } : {}),
  };

  let attempt = 0;
  while (true) {
    try {
      const response = await withTimeout(
        resend.batch.send(payloads, requestOptions),
        timeoutMs,
        'Resend batch.send'
      );

      if (response?.error) {
        const err = new Error(response.error.message || 'Gửi batch email qua Resend thất bại');
        err.statusCode = response.error.statusCode || response.error.status || 400;
        err.name = response.error.name || 'ResendBatchError';
        err.errorType = classifyResendError(err);
        throw err;
      }

      return {
        data: response?.data?.data || response?.data || [],
        errors: response?.data?.errors || [],
      };
    } catch (error) {
      const errorType = error.errorType || classifyResendError(error);
      error.errorType = errorType;

      if (errorType === 'transient' && attempt < maxRetries) {
        attempt += 1;
        await sleep(600 * Math.pow(2, attempt - 1));
        continue;
      }
      throw error;
    }
  }
};

/**
 * Wrapper tương thích ngược cho caller cũ (khuyến nghị gọi qua `mail-core.service.js`).
 */
const sendMail = async (toOrOptions, subject, html) => {
  if (toOrOptions && typeof toOrOptions === 'object' && !Array.isArray(toOrOptions)) {
    return sendRawEmail(toOrOptions);
  }
  return sendRawEmail({ to: toOrOptions, subject, html });
};

module.exports = {
  getResendClient,
  classifyResendError,
  sendRawEmail,
  sendBatchEmails,
  sendMail,
};
