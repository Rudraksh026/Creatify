const { rateLimit, ipKeyGenerator } = require("express-rate-limit");
const env = require("../config/env");

const handler = (message) => (req, res) => {
  const resetMs = req.rateLimit?.resetTime ? req.rateLimit.resetTime.getTime() - Date.now() : 60000;
  const seconds = Math.max(1, Math.ceil(resetMs / 1000));
  res.setHeader("Retry-After", String(seconds));
  const wait = seconds > 90 ? `${Math.ceil(seconds / 60)} minutes` : `${seconds} seconds`;
  res.status(429).json({ success: false, message: `${message} Try again in ${wait}.`, code: "RATE_LIMITED", requestId: req.id, retryAfterSeconds: seconds });
};

const make = (opts) =>
  env.RATE_LIMIT_ENABLED
    ? rateLimit({ standardHeaders: true, legacyHeaders: false, ...opts })
    : (_req, _res, next) => next();

const general = make({ windowMs: 60 * 1000, limit: env.RATE_LIMIT_MAX, handler: handler("Too many requests.") });

// Sign-in and registration attempts are counted per address and email together.
const authAttempts = make({
  windowMs: env.AUTH_RATE_LIMIT_WINDOW_MIN * 60 * 1000,
  limit: env.AUTH_RATE_LIMIT_MAX,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}:${String(req.body?.email || "").toLowerCase().slice(0, 120)}`,
  handler: handler("Too many attempts."),
});

const passwordReset = make({ windowMs: 60 * 60 * 1000, limit: 10, handler: handler("Too many reset requests.") });
const generation = make({ windowMs: 60 * 1000, limit: 20, handler: handler("You are sending requests too quickly.") });
const upload = make({ windowMs: 60 * 1000, limit: 30, handler: handler("Too many uploads.") });

module.exports = { general, authAttempts, passwordReset, generation, upload };
