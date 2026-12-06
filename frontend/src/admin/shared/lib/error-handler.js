/**
 * Chuẩn hóa lỗi API/ứng dụng cho toàn bộ phân hệ Admin.
 * Tương thích với object lỗi từ `api-client.js` (có metadata status, axiosCode, isCanceled, isTimeout, isNetworkError)
 * cũng như lỗi Axios gốc hoặc Error JS thông thường.
 */

export const ADMIN_ERROR_TYPES = Object.freeze({
  CANCELED: 'CANCELED',
  NETWORK: 'NETWORK',
  TIMEOUT: 'TIMEOUT',
  VALIDATION: 'VALIDATION',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  SERVER: 'SERVER',
  UNKNOWN: 'UNKNOWN',
});

export const DEFAULT_ERROR_MESSAGES = Object.freeze({
  [ADMIN_ERROR_TYPES.CANCELED]: 'Yêu cầu đã được hủy.',
  [ADMIN_ERROR_TYPES.NETWORK]:
    'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng hoặc thử lại sau.',
  [ADMIN_ERROR_TYPES.TIMEOUT]: 'Máy chủ phản hồi quá lâu. Vui lòng thử lại.',
  [ADMIN_ERROR_TYPES.VALIDATION]: 'Dữ liệu gửi lên chưa hợp lệ. Vui lòng kiểm tra lại thông tin.',
  [ADMIN_ERROR_TYPES.UNAUTHORIZED]:
    'Phiên đăng nhập không còn hợp lệ. Hệ thống sẽ yêu cầu đăng nhập lại.',
  [ADMIN_ERROR_TYPES.FORBIDDEN]: 'Bạn không có quyền thực hiện thao tác này.',
  [ADMIN_ERROR_TYPES.NOT_FOUND]: 'Không tìm thấy dữ liệu hoặc tài nguyên được yêu cầu.',
  [ADMIN_ERROR_TYPES.SERVER]:
    'Máy chủ đang gặp sự cố hoặc dịch vụ tạm thời không khả dụng. Vui lòng thử lại sau.',
  [ADMIN_ERROR_TYPES.UNKNOWN]:
    'Đã xảy ra lỗi. Vui lòng thử lại hoặc liên hệ quản trị hệ thống.',
});

const UNSAFE_RAW_MESSAGE_PATTERNS = [
  /^network error$/i,
  /^request failed with status code/i,
  /^timeout of \d+ms exceeded/i,
  /^canceled$/i,
  /^\s*</, // HTML error page từ proxy
  /\b(ECONNREFUSED|ENOTFOUND|TypeError|ReferenceError|SyntaxError)\b/,
];

function isSafeDisplayMessage(msg) {
  if (typeof msg !== 'string') return false;
  const trimmed = msg.trim();
  if (!trimmed || trimmed.length > 400) return false;
  return !UNSAFE_RAW_MESSAGE_PATTERNS.some((pattern) => pattern.test(trimmed));
}

function extractFieldErrors(err) {
  const list = err?.errors || err?.response?.data?.errors;
  if (!Array.isArray(list) || list.length === 0) return {};

  const map = {};
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const key = item.field || item.path || item.param;
    const msg = item.message || item.msg;
    if (key && msg && !map[key]) {
      map[key] = msg;
    }
  }
  return map;
}

export function isCanceledError(err) {
  if (!err) return false;
  return Boolean(
    err.isCanceled ||
      err.axiosCode === 'ERR_CANCELED' ||
      err.code === 'ERR_CANCELED' ||
      err.name === 'CanceledError' ||
      err.name === 'AbortError'
  );
}

export function parseAdminError(err, fallbackMessage = '') {
  if (isCanceledError(err)) {
    return {
      type: ADMIN_ERROR_TYPES.CANCELED,
      title: 'Đã hủy yêu cầu',
      message: DEFAULT_ERROR_MESSAGES[ADMIN_ERROR_TYPES.CANCELED],
      status: null,
      code: 'ERR_CANCELED',
      retryable: false,
      isCanceled: true,
      fieldErrors: {},
    };
  }

  const status = err?.status ?? err?.response?.status ?? null;
  const axiosCode = err?.axiosCode ?? err?.code ?? null;
  const backendMessage = err?.response?.data?.message || err?.message;
  const code = err?.code || err?.response?.data?.code || axiosCode || null;
  const fieldErrors = extractFieldErrors(err);

  const isTimeout = Boolean(err?.isTimeout || axiosCode === 'ECONNABORTED');
  const isNetwork = Boolean(
    err?.isNetworkError ||
      axiosCode === 'ERR_NETWORK' ||
      (!status && backendMessage === 'Network Error')
  );

  let type = ADMIN_ERROR_TYPES.UNKNOWN;
  let title = 'Đã xảy ra lỗi';
  let retryable = true;

  if (isTimeout) {
    type = ADMIN_ERROR_TYPES.TIMEOUT;
    title = 'Hết thời gian chờ';
    retryable = true;
  } else if (isNetwork) {
    type = ADMIN_ERROR_TYPES.NETWORK;
    title = 'Không thể kết nối máy chủ';
    retryable = true;
  } else if (status === 400 || status === 422) {
    type = ADMIN_ERROR_TYPES.VALIDATION;
    title = 'Dữ liệu chưa hợp lệ';
    retryable = false;
  } else if (status === 401) {
    type = ADMIN_ERROR_TYPES.UNAUTHORIZED;
    title = 'Phiên đăng nhập không hợp lệ';
    retryable = false;
  } else if (status === 403) {
    type = ADMIN_ERROR_TYPES.FORBIDDEN;
    title = 'Không có quyền thực hiện';
    retryable = false;
  } else if (status === 404) {
    type = ADMIN_ERROR_TYPES.NOT_FOUND;
    title = 'Không tìm thấy dữ liệu';
    retryable = false;
  } else if (typeof status === 'number' && status >= 500) {
    type = ADMIN_ERROR_TYPES.SERVER;
    title = 'Sự cố máy chủ';
    retryable = true;
  }

  // Với lỗi 5xx / timeout / network, ưu tiên thông điệp chuẩn an toàn;
  // với lỗi nghiệp vụ (400/403/404/409...) hoặc khi có message an toàn từ BE, ưu tiên message BE.
  const preferBackendMessage =
    type !== ADMIN_ERROR_TYPES.NETWORK &&
    type !== ADMIN_ERROR_TYPES.TIMEOUT &&
    type !== ADMIN_ERROR_TYPES.SERVER;

  const message =
    preferBackendMessage && isSafeDisplayMessage(backendMessage)
      ? backendMessage.trim()
      : isSafeDisplayMessage(fallbackMessage) && type === ADMIN_ERROR_TYPES.UNKNOWN
        ? fallbackMessage.trim()
        : DEFAULT_ERROR_MESSAGES[type];

  return {
    type,
    title,
    message,
    status,
    code,
    retryable,
    isCanceled: false,
    fieldErrors,
  };
}

export function getErrorMessage(err, fallbackMessage = '') {
  return parseAdminError(err, fallbackMessage).message;
}
