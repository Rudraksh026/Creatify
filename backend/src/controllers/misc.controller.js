const dashboardService = require("../services/dashboard.service");
const notificationService = require("../services/notification.service");
const searchService = require("../services/search.service");
const storage = require("../services/storage");
const path = require("node:path");
const mongoose = require("mongoose");
const { ok } = require("../utils/respond");
const { AppError } = require("../utils/app-error");

exports.stats = async (req, res) => ok(res, await dashboardService.stats(req.user));
exports.activity = async (req, res) => ok(res, await dashboardService.activity(req.user));
exports.search = async (req, res) => ok(res, await searchService.search(req.user, req.valid.query.q));

exports.notifications = async (req, res) => ok(res, await notificationService.list(req.user));
exports.markRead = async (req, res) => ok(res, { notification: await notificationService.markRead(req.user, req.valid.params.id) });
exports.markAllRead = async (req, res) => {
  await notificationService.markAllRead(req.user);
  return ok(res, null, "All notifications marked as read.");
};

exports.health = (_req, res) => res.json({ status: "ok" });
exports.ready = async (_req, res) => {
  const checks = { database: mongoose.connection.readyState === 1, storage: false };
  try {
    await storage.ping();
    checks.storage = true;
  } catch {
    /* reported below */
  }
  const ready = Object.values(checks).every(Boolean);
  res.status(ready ? 200 : 503).json({ status: ready ? "ready" : "not_ready", checks });
};

const TYPES = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".mp4": "video/mp4", ".webm": "video/webm" };

// Signed file delivery. The link itself is the permission, so it expires and cannot be edited.
exports.file = async (req, res) => {
  const { k, exp, sig, dl, n } = req.query;
  if (typeof k !== "string" || !storage.verifySignature(k, exp, sig)) throw new AppError(403, "FORBIDDEN", "This link is invalid or has expired.");
  let stat;
  try {
    stat = await storage.stat(k);
  } catch {
    throw new AppError(404, "NOT_FOUND", "That file was not found.");
  }
  res.setHeader("Content-Type", TYPES[path.extname(k).toLowerCase()] || "application/octet-stream");
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Cache-Control", "private, max-age=300");
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  if (dl === "1") {
    const name = String(n || "download").replace(/[^\w.\- ()]/g, "_").slice(0, 120);
    res.setHeader("Content-Disposition", `attachment; filename="${name}"`);
  }
  // Video players ask for byte ranges so seeking works.
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
  if (range && (range[1] || range[2])) {
    let start = range[1] ? Number(range[1]) : Math.max(0, stat.size - Number(range[2]));
    let end = range[1] && range[2] ? Math.min(Number(range[2]), stat.size - 1) : stat.size - 1;
    if (start > end || start >= stat.size) {
      res.status(416).setHeader("Content-Range", `bytes */${stat.size}`);
      return res.end();
    }
    res.status(206);
    res.setHeader("Content-Range", `bytes ${start}-${end}/${stat.size}`);
    res.setHeader("Content-Length", end - start + 1);
    return storage.stream(k, { start, end }).on("error", () => res.destroy()).pipe(res);
  }
  res.setHeader("Content-Length", stat.size);
  storage.stream(k).on("error", () => res.destroy()).pipe(res);
};
