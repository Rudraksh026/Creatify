// End-to-end API check against a running server. Usage: API_URL=http://localhost:5000 node scripts/smoke-test.js
// Start the server with AI_AUTORUN=false (requests stay pending) and REFRESH_REUSE_LEEWAY_SECONDS=1 so reuse detection can be tested quickly.
// Optional: RESET_LOG=/path/to/server.log lets the test read the password reset link the server prints.
const fs = require("node:fs");
const sharp = require("sharp");

const BASE = (process.env.API_URL || "http://localhost:5000") + "/api/v1";
let passed = 0;
let failed = 0;

function check(name, cond, extra = "") {
  if (cond) {
    passed++;
    console.log(`  PASS ${name}`);
  } else {
    failed++;
    console.log(`  FAIL ${name} ${extra}`);
  }
}

async function call(method, path, { body, token, cookie, csrf, form, raw } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (cookie) headers.Cookie = cookie;
  if (csrf) headers["X-Requested-With"] = "creatify";
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const res = await fetch(path.startsWith("http") ? path : BASE + path, { method, headers, body: payload, redirect: "manual" });
  const setCookie = (res.headers.getSetCookie?.() || []).find((c) => c.startsWith("creatify_rt="));
  const newCookie = setCookie ? setCookie.split(";")[0] : undefined;
  if (raw) return { status: res.status, headers: res.headers, buf: Buffer.from(await res.arrayBuffer()), cookie: newCookie };
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* no body */
  }
  return { status: res.status, json, headers: res.headers, cookie: newCookie };
}

const png = (color) => sharp({ create: { width: 600, height: 800, channels: 3, background: color } }).png().toBuffer();
const uploadForm = (projectId, files) => {
  const f = new FormData();
  f.append("projectId", projectId);
  files.forEach(({ name, type, data }) => f.append("files", new Blob([data], { type }), name));
  return f;
};

async function main() {
  const stamp = Date.now();
  const A = { name: "Alice Test", email: `alice${stamp}@example.com`, password: "Passw0rdA1", confirmPassword: "Passw0rdA1" };
  const B = { name: "Bob Test", email: `bob${stamp}@example.com`, password: "Passw0rdB1", confirmPassword: "Passw0rdB1" };

  console.log("Health");
  let r = await call("GET", "http://localhost:" + (process.env.PORT || 5000) + "/health");
  check("health ok", r.status === 200);
  r = await call("GET", "http://localhost:" + (process.env.PORT || 5000) + "/ready");
  check("ready ok (db + storage)", r.status === 200, JSON.stringify(r.json));

  console.log("Registration and sign in");
  r = await call("POST", "/auth/register", { body: { ...A, password: "weak", confirmPassword: "weak" } });
  check("weak password rejected with field errors", r.status === 422 && r.json.errors?.password, JSON.stringify(r.json));
  r = await call("POST", "/auth/register", { body: { ...A, confirmPassword: "Different1A" } });
  check("password mismatch rejected", r.status === 422 && r.json.errors?.confirmPassword);
  r = await call("POST", "/auth/register", { body: { ...A, email: { $gt: "" } } });
  check("operator injection rejected", r.status === 422);
  r = await call("POST", "/auth/register", { body: A });
  check("register 201 with token + cookie", r.status === 201 && r.json.data.accessToken && r.cookie, JSON.stringify(r.json));
  let tokenA = r.json.data.accessToken;
  check("response has no password hash", !JSON.stringify(r.json).includes("passwordHash"));
  r = await call("POST", "/auth/register", { body: A });
  check("duplicate email 409", r.status === 409 && r.json.code === "EMAIL_TAKEN");
  r = await call("POST", "/auth/login", { body: { email: A.email, password: "WrongPass1" } });
  const wrongPw = r.json;
  check("wrong password 401", r.status === 401 && r.json.code === "INVALID_CREDENTIALS");
  r = await call("POST", "/auth/login", { body: { email: "nobody@example.com", password: "WrongPass1" } });
  check("unknown email gives identical message", r.status === 401 && r.json.message === wrongPw.message);
  r = await call("POST", "/auth/login", { body: { email: A.email, password: A.password, rememberMe: true } });
  check("login ok", r.status === 200 && r.json.data.user.email === A.email);
  tokenA = r.json.data.accessToken;
  let cookieA = r.cookie;
  r = await call("GET", "/auth/me");
  check("me without token 401", r.status === 401);
  r = await call("GET", "/auth/me", { token: tokenA });
  check("me with token", r.status === 200 && r.json.data.user.role === "user");
  r = await call("GET", "/auth/me", { token: "garbage" });
  check("bad token 401", r.status === 401);

  console.log("Refresh rotation and reuse detection");
  r = await call("POST", "/auth/refresh", { cookie: cookieA });
  check("refresh without header blocked (CSRF)", r.status === 403);
  r = await call("POST", "/auth/refresh", { cookie: cookieA, csrf: true });
  check("refresh rotates cookie", r.status === 200 && r.cookie && r.cookie !== cookieA);
  const oldCookie = cookieA;
  cookieA = r.cookie;
  tokenA = r.json.data.accessToken;
  await new Promise((s) => setTimeout(s, 1200));
  r = await call("POST", "/auth/refresh", { cookie: oldCookie, csrf: true });
  check("reused refresh token rejected", r.status === 401);
  r = await call("POST", "/auth/refresh", { cookie: cookieA, csrf: true });
  check("reuse revoked the whole session family", r.status === 401);
  r = await call("POST", "/auth/login", { body: { email: A.email, password: A.password } });
  tokenA = r.json.data.accessToken;
  cookieA = r.cookie;

  console.log("Projects");
  r = await call("POST", "/projects", { token: tokenA, body: { name: "ab" } });
  check("short project name rejected", r.status === 422 && r.json.errors?.name);
  r = await call("POST", "/projects", { token: tokenA, body: { name: "Amber Serum", description: "Launch", productName: "Serum 30ml" } });
  check("project created as draft", r.status === 201 && r.json.data.project.status === "draft");
  const projectId = r.json.data.project.id;
  await call("POST", "/projects", { token: tokenA, body: { name: "Second Project" } });
  r = await call("GET", "/projects?search=amber&status=draft", { token: tokenA });
  check("search + filter", r.status === 200 && r.json.data.total === 1 && r.json.data.items[0].id === projectId);
  r = await call("GET", "/projects?search=" + encodeURIComponent(".*"), { token: tokenA });
  check("regex characters are escaped in search", r.status === 200 && r.json.data.total === 0);
  r = await call("PATCH", `/projects/${projectId}`, { token: tokenA, body: { name: "Amber Serum Launch", status: "active" } });
  check("rename + status", r.status === 200 && r.json.data.project.status === "active");
  r = await call("PATCH", `/projects/${projectId}`, { token: tokenA, body: { userId: "x" } });
  check("mass assignment rejected", r.status === 422);

  console.log("Uploads");
  const good = await png({ r: 200, g: 120, b: 40 });
  r = await call("POST", "/assets/upload", { token: tokenA, form: uploadForm(projectId, [{ name: "serum.png", type: "image/png", data: good }]) });
  check("png uploaded", r.status === 201 && r.json.data.items[0].kind === "uploaded", JSON.stringify(r.json));
  const asset = r.json.data.items[0];
  check("dimensions and ratio detected", asset.width === 600 && asset.height === 800 && asset.aspect === "4:5");
  r = await call("POST", "/assets/upload", { token: tokenA, form: uploadForm(projectId, [{ name: "evil.png", type: "image/png", data: Buffer.from("<script>alert(1)</script>".repeat(5)) }]) });
  check("renamed non-image rejected (magic bytes)", r.status === 415, JSON.stringify(r.json));
  r = await call("POST", "/assets/upload", { token: tokenA, form: uploadForm(projectId, [{ name: "big.png", type: "image/png", data: Buffer.concat([good, Buffer.alloc(11 * 1024 * 1024)]) }]) });
  check("oversize file 413", r.status === 413, `status ${r.status}`);
  r = await call("GET", asset.url, { raw: true });
  check("signed url serves the image", r.status === 200 && r.headers.get("content-type") === "image/png" && r.buf.length === good.length);
  r = await call("GET", asset.thumbnailUrl, { raw: true });
  check("thumbnail is webp", r.status === 200 && r.headers.get("content-type") === "image/webp");
  r = await call("GET", asset.downloadUrl, { raw: true });
  check("download url sets attachment", /attachment; filename="serum.png"/.test(r.headers.get("content-disposition") || ""));
  r = await call("GET", asset.url.replace(/sig=[^&]+/, "sig=AAAA"), { raw: true });
  check("tampered signature 403", r.status === 403);
  r = await call("GET", asset.url.replace(/exp=\d+/, "exp=1"), { raw: true });
  check("expired link 403", r.status === 403);
  r = await call("GET", asset.url.replace(/k=[^&]+/, "k=" + encodeURIComponent("../../etc/passwd")), { raw: true });
  check("path traversal blocked", r.status === 403);
  r = await call("GET", `/projects/${projectId}`, { token: tokenA });
  check("project asset count + thumbnail", r.json.data.project.assetCount === 1 && !!r.json.data.project.thumbnail);
  r = await call("GET", "/assets?category=uploaded&search=serum", { token: tokenA });
  check("library list with tab counts", r.status === 200 && r.json.data.total === 1 && r.json.data.tabCounts.uploaded === 1);

  console.log("Generation requests");
  const gen = (key, extra = {}) => ({ projectId, assetId: asset.id, prompt: "Premium serum bottle on a violet backdrop", style: "Luxury and Premium", aspectRatio: "4:5", outputs: 2, requestKey: key, ...extra });
  r = await call("POST", "/ai/images", { token: tokenA, body: gen("key-aaaaaaaa1") });
  check("image request saved as pending", r.status === 201 && r.json.data.generation.status === "pending");
  const genId = r.json.data.generation.id;
  r = await call("POST", "/ai/images", { token: tokenA, body: gen("key-aaaaaaaa1") });
  check("same request key returns same generation", r.status === 200 && r.json.data.generation.id === genId);
  r = await call("POST", "/ai/images", { token: tokenA, body: gen("key-aaaaaaaa2", { aspectRatio: "2:3" }) });
  check("invalid aspect ratio rejected", r.status === 422);
  r = await call("POST", "/ai/videos", { token: tokenA, body: { projectId, assetId: asset.id, prompt: "Slow push in", style: "Cinematic Product Reveal", aspectRatio: "16:9", duration: 8, requestKey: "key-video-0001" } });
  check("video request saved", r.status === 201 && r.json.data.generation.type === "video");
  r = await call("POST", "/ai/images", { token: tokenA, body: gen("key-aaaaaaaa3") });
  check("third active request ok", r.status === 201);
  r = await call("POST", "/ai/images", { token: tokenA, body: gen("key-aaaaaaaa4") });
  check("concurrency limit enforced", r.status === 429 && r.json.code === "TOO_MANY_ACTIVE", JSON.stringify(r.json));
  r = await call("GET", "/ai/generations?status=active", { token: tokenA });
  check("active list", r.status === 200 && r.json.data.total === 3);
  r = await call("POST", `/ai/generations/${genId}/cancel`, { token: tokenA });
  check("cancel pending", r.status === 200 && r.json.data.generation.status === "cancelled");
  r = await call("POST", `/ai/generations/${genId}/cancel`, { token: tokenA });
  check("cancel twice refused", r.status === 409 && r.json.code === "GENERATION_NOT_CANCELLABLE");
  r = await call("POST", `/ai/generations/${genId}/regenerate`, { token: tokenA, body: { requestKey: "key-regen-0001", prompt: "Warmer light" } });
  check("regenerate links to parent", r.status === 201 && r.json.data.generation.parentGenerationId === genId);

  console.log("Dashboard, search, notifications, usage");
  r = await call("GET", "/dashboard/stats", { token: tokenA });
  check("stats", r.status === 200 && r.json.data.projects === 2 && r.json.data.checklist.uploadedImage && r.json.data.checklist.requestedImage, JSON.stringify(r.json.data));
  r = await call("GET", "/dashboard/activity", { token: tokenA });
  check("activity", r.status === 200 && r.json.data.recentProjects.length === 2 && r.json.data.recentActivity.length >= 3);
  r = await call("GET", "/search?q=serum", { token: tokenA });
  check("search finds project and media", r.status === 200 && r.json.data.projects.length >= 1 && r.json.data.media.length === 1);
  r = await call("GET", "/users/usage", { token: tokenA });
  check("usage counts requests and storage", r.status === 200 && r.json.data.images.used >= 2 && r.json.data.videos.used === 1 && r.json.data.storage.usedBytes > 0);
  r = await call("GET", "/notifications", { token: tokenA });
  check("welcome notification", r.status === 200 && r.json.data.unread === 1);
  r = await call("POST", "/notifications/read-all", { token: tokenA });
  r = await call("GET", "/notifications", { token: tokenA });
  check("mark all read", r.json.data.unread === 0);

  console.log("Another user cannot reach Alice's data");
  r = await call("POST", "/auth/register", { body: B });
  const tokenB = r.json.data.accessToken;
  r = await call("GET", `/projects/${projectId}`, { token: tokenB });
  check("foreign project 404", r.status === 404);
  r = await call("PATCH", `/projects/${projectId}`, { token: tokenB, body: { name: "Hijacked" } });
  check("foreign project update 404", r.status === 404);
  r = await call("DELETE", `/projects/${projectId}`, { token: tokenB });
  check("foreign project delete 404", r.status === 404);
  r = await call("GET", `/assets/${asset.id}`, { token: tokenB });
  check("foreign asset 404", r.status === 404);
  r = await call("DELETE", `/assets/${asset.id}`, { token: tokenB });
  check("foreign asset delete 404", r.status === 404);
  r = await call("GET", `/ai/generations/${genId}`, { token: tokenB });
  check("foreign generation 404", r.status === 404);
  r = await call("POST", "/assets/upload", { token: tokenB, form: uploadForm(projectId, [{ name: "x.png", type: "image/png", data: good }]) });
  check("upload into foreign project 404", r.status === 404);
  r = await call("POST", "/ai/images", { token: tokenB, body: gen("key-bbbbbbbb1") });
  check("generate from foreign asset 404", r.status === 404);
  r = await call("GET", "/projects", { token: tokenB });
  check("Bob sees none of Alice's projects", r.json.data.total === 0);
  r = await call("GET", "/assets", { token: tokenB });
  check("Bob's library is empty", r.json.data.total === 0);

  console.log("Password change and reset");
  r = await call("PATCH", "/users/change-password", { token: tokenA, cookie: cookieA, body: { currentPassword: "nope", newPassword: "NewPassw0rd1", confirmPassword: "NewPassw0rd1" } });
  check("wrong current password rejected", r.status === 422 && r.json.errors?.currentPassword);
  const other = await call("POST", "/auth/login", { body: { email: A.email, password: A.password } });
  r = await call("PATCH", "/users/change-password", { token: tokenA, cookie: cookieA, body: { currentPassword: A.password, newPassword: "NewPassw0rd1", confirmPassword: "NewPassw0rd1" } });
  check("password changed", r.status === 200);
  r = await call("POST", "/auth/refresh", { cookie: other.cookie, csrf: true });
  check("other device signed out", r.status === 401);
  r = await call("POST", "/auth/refresh", { cookie: cookieA, csrf: true });
  check("current device stays signed in", r.status === 200);
  cookieA = r.cookie;
  r = await call("POST", "/auth/login", { body: { email: A.email, password: "NewPassw0rd1" } });
  check("new password works", r.status === 200);

  r = await call("POST", "/auth/forgot-password", { body: { email: "ghost@example.com" } });
  const msgUnknown = r.json.message;
  r = await call("POST", "/auth/forgot-password", { body: { email: A.email } });
  check("forgot gives same message for known and unknown", r.status === 200 && r.json.message === msgUnknown);
  if (process.env.RESET_LOG && fs.existsSync(process.env.RESET_LOG)) {
    await new Promise((s) => setTimeout(s, 300));
    const log = fs.readFileSync(process.env.RESET_LOG, "utf8");
    const links = [...log.matchAll(/reset-password\?token=([\w-]+)/g)];
    const token = links.at(-1)?.[1];
    check("reset link printed to the log", !!token);
    r = await call("POST", "/auth/reset-password", { body: { token: "x".repeat(40), password: "BrandNew1Pass", confirmPassword: "BrandNew1Pass" } });
    check("bad reset token 400", r.status === 400 && r.json.code === "INVALID_RESET_TOKEN");
    r = await call("POST", "/auth/reset-password", { body: { token, password: "BrandNew1Pass", confirmPassword: "BrandNew1Pass" } });
    check("reset works", r.status === 200);
    r = await call("POST", "/auth/reset-password", { body: { token, password: "AnotherNew1Pass", confirmPassword: "AnotherNew1Pass" } });
    check("reset link is single use", r.status === 400);
    r = await call("POST", "/auth/login", { body: { email: A.email, password: "BrandNew1Pass" } });
    check("login after reset", r.status === 200);
    tokenA = r.json.data.accessToken;
    cookieA = r.cookie;
  }

  console.log("Profile, deletion, cleanup");
  r = await call("PATCH", "/users/profile", { token: tokenA, body: { name: "Alice Renamed", preferences: { defaultAspect: "9:16", notifyFailure: false } } });
  check("profile + preferences saved", r.status === 200 && r.json.data.user.name === "Alice Renamed" && r.json.data.user.preferences.defaultAspect === "9:16");
  r = await call("PATCH", "/users/profile", { token: tokenA, body: { role: "admin" } });
  check("role escalation rejected", r.status === 422);
  r = await call("DELETE", `/assets/${asset.id}`, { token: tokenA });
  check("asset deleted", r.status === 200);
  r = await call("GET", asset.url, { raw: true });
  check("deleted file no longer served", r.status === 404);
  r = await call("DELETE", `/projects/${projectId}`, { token: tokenA });
  check("project deleted", r.status === 200);
  r = await call("POST", "/auth/logout", { cookie: cookieA, csrf: true });
  check("logout", r.status === 200);
  r = await call("POST", "/auth/refresh", { cookie: cookieA, csrf: true });
  check("refresh after logout fails", r.status === 401);
  r = await call("DELETE", "/users/account", { token: tokenB, body: { confirmation: "nope" } });
  check("account deletion needs confirmation", r.status === 422);
  r = await call("DELETE", "/users/account", { token: tokenB, body: { confirmation: "DELETE" } });
  check("account deleted", r.status === 200);
  r = await call("GET", "/auth/me", { token: tokenB });
  check("deleted account token no longer works", r.status === 401);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
