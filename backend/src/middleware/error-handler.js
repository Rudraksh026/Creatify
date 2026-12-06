const { ZodError } = require("zod");
const multer = require("multer");
const mongoose = require("mongoose");
const env = require("../config/env");
const { AppError, E } = require("../utils/app-error");

const notFound = (req, res) =>
  res.status(404).json({ success: false, message: "That page does not exist.", code: "NOT_FOUND", requestId: req.id });

// Maps every failure to the standard error shape. Internal details are logged, never returned.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, _next) => {
  let e = err;

  if (e instanceof ZodError) e = E.validation("Please check the highlighted fields.");
  else if (e instanceof multer.MulterError) {
    if (e.code === "LIMIT_FILE_SIZE") e = E.tooLarge(env.MAX_UPLOAD_MB);
    else if (e.code === "LIMIT_FILE_COUNT") e = E.validation(`You can upload up to ${env.MAX_FILES_PER_UPLOAD} files at once.`);
    else e = E.validation("The upload could not be read.");
  } else if (e instanceof mongoose.Error.CastError) e = E.notFound();
  else if (e instanceof mongoose.Error.ValidationError) e = E.validation("Some fields are not valid.");
  else if (e?.code === 11000) e = E.conflict("DUPLICATE", "That item already exists.");
  else if (e?.type === "entity.too.large") e = new AppError(413, "FILE_TOO_LARGE", "The request is too large.");
  else if (e?.type === "entity.parse.failed") e = E.validation("The request body is not valid JSON.");

  const known = e instanceof AppError;
  const status = known ? e.status : 500;
  if (!known) console.error(`[${req.id}] ${req.method} ${req.originalUrl}`, err);

  const body = {
    success: false,
    message: known ? e.message : "Something went wrong on our side. Try again, or contact support with the request ID.",
    code: known ? e.code : "INTERNAL_ERROR",
    requestId: req.id,
  };
  if (known && e.details) body.errors = e.details;
  if (!env.IS_PROD && !known) body.debug = String(err?.message || err);
  res.status(status).json(body);
};

module.exports = { notFound, errorHandler };
