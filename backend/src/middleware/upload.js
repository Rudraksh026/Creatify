const multer = require("multer");
const env = require("../config/env");

// Files are held in memory only long enough to verify and store them.
module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: env.MAX_FILES_PER_UPLOAD, fields: 10 },
});
