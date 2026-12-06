const authService = require("../services/auth.service");
const userService = require("../services/user.service");
const { ok } = require("../utils/respond");
const { setRefreshCookie, clearRefreshCookie, readRefreshCookie } = require("../utils/cookies");

const ctx = (req) => ({ ip: req.ip, userAgent: req.get("user-agent") });

function respondWithSession(res, { user, session }, message, status = 200) {
  setRefreshCookie(res, session.refreshToken, session.maxAgeMs);
  return ok(res, { user: userService.toDto(user), accessToken: session.accessToken }, message, status);
}

exports.register = async (req, res) => respondWithSession(res, await authService.register(req.body, ctx(req)), "Account created.", 201);
exports.login = async (req, res) => respondWithSession(res, await authService.login(req.body, ctx(req)), "Signed in.");

exports.refresh = async (req, res) => {
  try {
    return respondWithSession(res, await authService.refresh(readRefreshCookie(req), ctx(req)), "Session refreshed.");
  } catch (err) {
    clearRefreshCookie(res);
    throw err;
  }
};

exports.logout = async (req, res) => {
  await authService.logout(readRefreshCookie(req));
  clearRefreshCookie(res);
  return ok(res, null, "Signed out.");
};

exports.me = async (req, res) => ok(res, { user: userService.toDto(req.user) });

exports.forgotPassword = async (req, res) => {
  await authService.forgotPassword(req.body.email);
  return ok(res, null, "If an account exists, a reset link is on its way.");
};

exports.resetPassword = async (req, res) => {
  await authService.resetPassword(req.body);
  return ok(res, null, "Your password has been reset. Sign in with your new password.");
};
