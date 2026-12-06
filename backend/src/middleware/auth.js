const { User } = require("../models");
const { E } = require("../utils/app-error");
const { verifyAccessToken } = require("../utils/tokens");

// Verifies the access token, then loads the user so suspension takes effect immediately.
async function requireAuth(req, _res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) throw E.unauthenticated();

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    if (err.name === "TokenExpiredError") throw E.tokenExpired();
    throw E.unauthenticated();
  }

  const user = await User.findById(payload.sub);
  if (!user || user.deletedAt) throw E.unauthenticated();
  if (user.status === "suspended") throw E.suspended();

  req.user = user;
  next();
}

const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) throw E.forbidden();
  next();
};

module.exports = { requireAuth, requireRole };
