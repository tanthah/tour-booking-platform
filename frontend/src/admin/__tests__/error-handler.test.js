import { describe, it, expect } from 'vitest';
import {
  ADMIN_ERROR_TYPES,
  DEFAULT_ERROR_MESSAGES,
  isCanceledError,
  parseAdminError,
  getErrorMessage,
} from '../shared/lib/error-handler';

describe('error-handler — parseAdminError', () => {
  it('identifies canceled requests (AbortController / ERR_CANCELED) silently', () => {
    const canceled = parseAdminError({ isCanceled: true, axiosCode: 'ERR_CANCELED' });
    expect(canceled.isCanceled).toBe(true);
    expect(canceled.type).toBe(ADMIN_ERROR_TYPES.CANCELED);
    expect(canceled.retryable).toBe(false);
    expect(isCanceledError({ name: 'AbortError' })).toBe(true);
  });

  it('classifies network and timeout errors as retryable with safe messages', () => {
    const networkErr = parseAdminError({ isNetworkError: true, message: 'Network Error' });
    expect(networkErr.type).toBe(ADMIN_ERROR_TYPES.NETWORK);
    expect(networkErr.retryable).toBe(true);
    expect(networkErr.message).toBe(DEFAULT_ERROR_MESSAGES.NETWORK);

    const timeoutErr = parseAdminError({ isTimeout: true, axiosCode: 'ECONNABORTED' });
    expect(timeoutErr.type).toBe(ADMIN_ERROR_TYPES.TIMEOUT);
    expect(timeoutErr.retryable).toBe(true);
    expect(timeoutErr.message).toBe(DEFAULT_ERROR_MESSAGES.TIMEOUT);
  });

  it('classifies HTTP 400 validation errors and extracts fieldErrors', () => {
    const err = parseAdminError({
      status: 400,
      message: 'Lý do phải tối thiểu 10 ký tự',
      errors: [
        { field: 'reason', message: 'Lý do quá ngắn' },
        { path: 'email', msg: 'Email không hợp lệ' },
      ],
    });
    expect(err.type).toBe(ADMIN_ERROR_TYPES.VALIDATION);
    expect(err.retryable).toBe(false);
    expect(err.message).toBe('Lý do phải tối thiểu 10 ký tự');
    expect(err.fieldErrors).toEqual({
      reason: 'Lý do quá ngắn',
      email: 'Email không hợp lệ',
    });
  });

  it('classifies 401, 403, 404, 500, and 503 properly', () => {
    expect(parseAdminError({ status: 401 }).type).toBe(ADMIN_ERROR_TYPES.UNAUTHORIZED);
    expect(parseAdminError({ status: 403 }).type).toBe(ADMIN_ERROR_TYPES.FORBIDDEN);
    expect(parseAdminError({ status: 404 }).type).toBe(ADMIN_ERROR_TYPES.NOT_FOUND);

    const server500 = parseAdminError({ status: 500, message: 'TypeError: cannot read x' });
    expect(server500.type).toBe(ADMIN_ERROR_TYPES.SERVER);
    expect(server500.retryable).toBe(true);
    expect(server500.message).toBe(DEFAULT_ERROR_MESSAGES.SERVER);

    const server503 = parseAdminError({ status: 503 });
    expect(server503.type).toBe(ADMIN_ERROR_TYPES.SERVER);
    expect(server503.retryable).toBe(true);
  });

  it('uses fallback message for unknown errors when backend message is unsafe or missing', () => {
    expect(getErrorMessage({ message: '<html>502</html>' }, 'Không thể lưu dữ liệu')).toBe(
      'Không thể lưu dữ liệu'
    );
  });
});
