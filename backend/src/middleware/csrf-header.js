const { AppError } = require("../utils/app-error");

// Cookie-based routes (refresh, logout) require a custom header that cross-site forms cannot send.
module.exports = (req, _res, next) => {
  if (req.get("X-Requested-With") !== "creatify") throw new AppError(403, "FORBIDDEN", "This request was blocked for your safety.");
  next();
};
