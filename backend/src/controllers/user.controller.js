const authService = require("../services/auth.service");
const userService = require("../services/user.service");
const { getUsage } = require("../services/usage.service");
const { ok } = require("../utils/respond");
const { clearRefreshCookie, readRefreshCookie } = require("../utils/cookies");

exports.getProfile = async (req, res) => ok(res, { user: userService.toDto(req.user) });
exports.updateProfile = async (req, res) => ok(res, { user: await userService.updateProfile(req.user, req.body) }, "Profile saved.");

exports.changePassword = async (req, res) => {
  const keep = await authService.familyIdFor(readRefreshCookie(req));
  await userService.changePassword(req.user, req.body, keep);
  return ok(res, null, "Password updated. Your other devices were signed out.");
};

exports.usage = async (req, res) => ok(res, await getUsage(req.user));

exports.deleteAccount = async (req, res) => {
  await userService.deleteAccount(req.user);
  clearRefreshCookie(res);
  return ok(res, null, "Your account and files were deleted.");
};
