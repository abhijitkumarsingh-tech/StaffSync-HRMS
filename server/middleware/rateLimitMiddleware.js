/**
 * Lightweight in-memory sliding-window rate limiter middleware for sensitive auth routes.
 */
const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 10,
  message = 'Too many requests. Please try again later.',
} = {}) => {
  const hits = new Map();

  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, timestamps] of hits.entries()) {
      const valid = timestamps.filter((ts) => now - ts < windowMs);
      if (valid.length === 0) {
        hits.delete(key);
      } else {
        hits.set(key, valid);
      }
    }
  }, windowMs);

  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref();
  }

  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const existing = (hits.get(key) || []).filter((ts) => now - ts < windowMs);

    if (existing.length >= max) {
      return res.status(429).json({
        success: false,
        message,
      });
    }

    existing.push(now);
    hits.set(key, existing);
    next();
  };
};

module.exports = { createRateLimiter };
