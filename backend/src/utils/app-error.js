class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const E = {
  validation: (message = "Some fields are not valid.", fields) => new AppError(422, "VALIDATION_ERROR", message, fields),
  unauthenticated: (message = "Please sign in to continue.") => new AppError(401, "UNAUTHENTICATED", message),
  tokenExpired: () => new AppError(401, "TOKEN_EXPIRED", "Your session needs to refresh."),
  invalidCredentials: () => new AppError(401, "INVALID_CREDENTIALS", "Email or password is incorrect."),
  sessionInvalid: () => new AppError(401, "SESSION_INVALID", "Your session has expired. Please sign in again."),
  forbidden: (message = "You do not have permission to do that.") => new AppError(403, "FORBIDDEN", message),
  suspended: () => new AppError(403, "ACCOUNT_SUSPENDED", "This account is suspended. Contact support for help."),
  notFound: (what = "That item") => new AppError(404, "NOT_FOUND", `${what} was not found.`),
  conflict: (code, message) => new AppError(409, code, message),
  tooLarge: (mb) => new AppError(413, "FILE_TOO_LARGE", `This file is too large. The limit is ${mb} MB.`),
  quota: () => new AppError(413, "STORAGE_QUOTA_EXCEEDED", "This upload would exceed your storage limit. Delete some files and try again."),
  unsupportedType: () => new AppError(415, "UNSUPPORTED_FILE_TYPE", "Use a JPG, PNG, or WebP image."),
  limit: (message) => new AppError(429, "DAILY_LIMIT_REACHED", message),
};

module.exports = { AppError, E };
