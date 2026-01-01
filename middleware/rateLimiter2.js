const rateLimit = require('express-rate-limit');

// ============================================
// HELPER: LOG BLOCKED REQUESTS
// ============================================
const logBlockedRequest = (req, type) => {
  const userId = req.user ? `User:${req.user.id}` : 'Guest';
  const ip = req.ip;
  const timestamp = new Date().toLocaleTimeString();

  console.warn(
    `\x1b[31m⚠️ [${timestamp}] ${type} LIMIT HIT → ${userId} | IP:${ip}\x1b[0m`
  );
};

// ============================================
// AUTH LIMITER (LOGIN)
// 50 attempts / 15 min PER EMAIL
// ============================================
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  keyGenerator: (req) => req.body.smail || req.ip,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    logBlockedRequest(req, 'AUTH');
    res.status(429).json({
      message: 'Too many login attempts. Please try again after 15 minutes.',
      retryAfter: Math.ceil(options.windowMs / 1000),
    });
  }
});

// ============================================
// TRANSACTION LIMITER (USER PAYMENTS)
// 30 transactions / min PER USER
// ============================================
const transactionLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  keyGenerator: (req) => req.user.id.toString(),
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    logBlockedRequest(req, 'TRANSACTION');
    res.status(429).json({
      message: 'Too many payment attempts. Please wait a moment.',
      retryAfter: Math.ceil(options.windowMs / 1000),
    });
  }
});

// ============================================
// OTP LIMITER (STRICT, UNCHANGED)
// 5 OTPs / 15 min PER EMAIL
// ============================================
const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => req.body.smail || req.ip,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    logBlockedRequest(req, 'OTP');
    res.status(429).json({
      message: 'Too many OTP requests. Please wait 15 minutes.',
      retryAfter: Math.ceil(options.windowMs / 1000),
    });
  }
});

// ============================================
// GENERAL API LIMITER
// 2000 requests / 15 min PER USER
// ============================================
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 2000,
  keyGenerator: (req) =>
    req.user ? req.user.id.toString() : req.ip,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    logBlockedRequest(req, 'API');
    res.status(429).json({
      message: 'Too many requests. Please slow down.',
      retryAfter: Math.ceil(options.windowMs / 1000),
    });
  }
});

// ============================================
// VENDOR LIMITER
// 1000 requests / min PER VENDOR
// ============================================
const vendorLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 1000,
  keyGenerator: (req) => req.user.id.toString(),
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    logBlockedRequest(req, 'VENDOR');
    res.status(429).json({
      message: 'Too many vendor requests. Please wait.',
      retryAfter: Math.ceil(options.windowMs / 1000),
    });
  }
});

module.exports = {
  authLimiter,
  transactionLimiter,
  strictLimiter,
  apiLimiter,
  vendorLimiter
};
