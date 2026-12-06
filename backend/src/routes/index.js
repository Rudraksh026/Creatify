const { Router } = require("express");
const { z } = require("zod");
const validate = require("../middleware/validate");
const { requireAuth } = require("../middleware/auth");
const csrf = require("../middleware/csrf-header");
const limits = require("../middleware/rate-limit");
const upload = require("../middleware/upload");
const { idParam, objectId } = require("../validators/common");
const aiV = require("../validators/ai");
const v = { auth: require("../validators/auth"), user: require("../validators/user"), project: require("../validators/project"), asset: require("../validators/asset"), gen: require("../validators/generation") };
const c = { auth: require("../controllers/auth.controller"), user: require("../controllers/user.controller"), project: require("../controllers/project.controller"), asset: require("../controllers/asset.controller"), ai: require("../controllers/ai.controller"), misc: require("../controllers/misc.controller") };

const api = Router();

// Auth (public routes, then cookie-based routes that need the custom header)
const auth = Router();
auth.post("/register", limits.authAttempts, validate({ body: v.auth.register }), c.auth.register);
auth.post("/login", limits.authAttempts, validate({ body: v.auth.login }), c.auth.login);
auth.post("/refresh", csrf, c.auth.refresh);
auth.post("/logout", csrf, c.auth.logout);
auth.get("/me", requireAuth, c.auth.me);
auth.post("/forgot-password", limits.passwordReset, validate({ body: v.auth.forgot }), c.auth.forgotPassword);
auth.post("/reset-password", limits.passwordReset, validate({ body: v.auth.reset }), c.auth.resetPassword);
api.use("/auth", auth);

// Signed file delivery (no token; the signature is the permission)
api.get("/files", c.misc.file);

// Everything below requires a signed-in user
api.use(requireAuth);

const users = Router();
users.get("/profile", c.user.getProfile);
users.patch("/profile", validate({ body: v.user.updateProfile }), c.user.updateProfile);
users.patch("/change-password", validate({ body: v.user.changePassword }), c.user.changePassword);
users.get("/usage", c.user.usage);
users.delete("/account", validate({ body: v.user.deleteAccount }), c.user.deleteAccount);
api.use("/users", users);

const projects = Router();
projects.post("/", validate({ body: v.project.create }), c.project.create);
projects.get("/", validate({ query: v.project.list }), c.project.list);
projects.get("/:id", validate({ params: idParam }), c.project.get);
projects.patch("/:id", validate({ params: idParam, body: v.project.update }), c.project.update);
projects.delete("/:id", validate({ params: idParam }), c.project.remove);
projects.get("/:id/activity", validate({ params: idParam }), c.project.activity);
api.use("/projects", projects);

const assets = Router();
assets.post("/upload", limits.upload, upload.array("files", 5), validate({ body: v.asset.upload }), c.asset.upload);
assets.get("/", validate({ query: v.asset.list }), c.asset.list);
assets.get("/project/:id", validate({ params: idParam }), c.asset.listForProject);
assets.post("/delete", validate({ body: z.object({ ids: z.array(objectId).min(1).max(50) }) }), c.asset.removeMany);
assets.patch("/:id/analysis", validate({ params: idParam, body: aiV.editAnalysis }), c.asset.editAnalysis);
assets.get("/:id", validate({ params: idParam }), c.asset.get);
assets.delete("/:id", validate({ params: idParam }), c.asset.remove);
api.use("/assets", assets);
api.use("/media", assets); // Same handlers. The media library reads from here.

const ai = Router();
ai.get("/options", c.ai.options);
ai.post("/analyze", limits.generation, validate({ body: aiV.analyze }), c.ai.analyze);
ai.post("/creative", limits.generation, validate({ body: aiV.creative }), c.ai.creative);
ai.post("/images", limits.generation, validate({ body: v.gen.image }), c.ai.createImage);
ai.post("/videos", limits.generation, validate({ body: v.gen.video }), c.ai.createVideo);
ai.get("/status/:id", validate({ params: idParam }), c.ai.status);
ai.get("/generations", validate({ query: v.gen.list }), c.ai.list);
ai.get("/generations/:id", validate({ params: idParam }), c.ai.get);
ai.post("/generations/:id/cancel", validate({ params: idParam }), c.ai.cancel);
ai.post("/generations/:id/regenerate", limits.generation, validate({ params: idParam, body: v.gen.regenerate }), c.ai.regenerate);
api.use("/ai", ai);

api.get("/dashboard/stats", c.misc.stats);
api.get("/dashboard/activity", c.misc.activity);
api.get("/search", validate({ query: z.object({ q: z.string().trim().min(1).max(80) }) }), c.misc.search);
api.get("/notifications", c.misc.notifications);
api.post("/notifications/read-all", c.misc.markAllRead);
api.patch("/notifications/:id/read", validate({ params: idParam }), c.misc.markRead);

module.exports = api;
