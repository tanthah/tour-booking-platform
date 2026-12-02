const ApiResponse = require('../utils/apiResponse');

/**
 * In-memory Rate Limiter Middleware (không dùng thư viện ngoài)
 * Giới hạn số request theo key (userId hoặc IP) trong cửa sổ thời gian windowMs.
 */
const createRateLimiter = ({
  windowMs = 10 * 60 * 1000,
  max = 10,
  message = 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.',
  keyGenerator = (req) => (req.user?._id ? `user:${req.user._id}` : `ip:${req.ip || 'unknown'}`),
} = {}) => {
  const store = new Map();

  // Dọn dẹp các bucket đã hết hạn định kỳ, không giữ tiến trình Node mở
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store.entries()) {
      if (entry.resetAt <= now) {
        store.delete(key);
      }
    }
  }, Math.max(windowMs, 60 * 1000));

  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref();
  }

  const middleware = (req, res, next) => {
    try {
      const now = Date.now();
      const key = keyGenerator(req);
      let entry = store.get(key);

      if (!entry || entry.resetAt <= now) {
        entry = { count: 1, resetAt: now + windowMs };
        store.set(key, entry);
        return next();
      }

      if (entry.count >= max) {
        const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
        res.set('Retry-After', String(retryAfterSec));
        return ApiResponse.error(res, 429, message);
      }

      entry.count += 1;
      return next();
    } catch (error) {
      return next(error);
    }
  };

  middleware.resetStore = () => store.clear();
  return middleware;
};

module.exports = { createRateLimiter };
