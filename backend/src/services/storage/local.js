const crypto = require("node:crypto");
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const path = require("node:path");
const env = require("../../config/env");

const root = path.resolve(process.cwd(), env.UPLOAD_DIR);
const SAFE_KEY = /^[A-Za-z0-9][A-Za-z0-9/_.-]*$/;

function resolveKey(key) {
  if (!SAFE_KEY.test(key) || key.includes("..")) throw new Error("Unsafe storage key");
  const full = path.resolve(root, key);
  if (!full.startsWith(root + path.sep)) throw new Error("Unsafe storage key");
  return full;
}

const sign = (key, exp) => crypto.createHmac("sha256", env.FILE_URL_SECRET).update(`${key}\n${exp}`).digest("base64url");

/**
 * Local disk adapter. It implements the same interface that the cloud adapters will implement in
 * Phase 4: put, remove, stream, getSignedUrl, verifySignature.
 */
module.exports = {
  name: "local",

  async put(key, buffer) {
    const full = resolveKey(key);
    await fsp.mkdir(path.dirname(full), { recursive: true });
    await fsp.writeFile(full, buffer, { flag: "wx" });
  },

  async remove(key) {
    if (!key) return;
    await fsp.rm(resolveKey(key), { force: true });
  },

  async removePrefix(prefix) {
    await fsp.rm(resolveKey(prefix.replace(/\/$/, "")), { recursive: true, force: true });
  },

  async stat(key) {
    return fsp.stat(resolveKey(key));
  },

  async readBuffer(key) {
    return fsp.readFile(resolveKey(key));
  },

  stream(key, options) {
    return fs.createReadStream(resolveKey(key), options);
  },

  async ping() {
    await fsp.mkdir(root, { recursive: true });
    await fsp.access(root, fs.constants.W_OK);
  },

  getSignedUrl(key, { download, fileName } = {}) {
    if (!key) return null;
    const exp = Math.floor(Date.now() / 1000) + env.SIGNED_URL_TTL_SECONDS;
    const params = new URLSearchParams({ k: key, exp: String(exp), sig: sign(key, exp) });
    if (download) {
      params.set("dl", "1");
      if (fileName) params.set("n", fileName);
    }
    return `${env.API_PUBLIC_URL}/api/v1/files?${params.toString()}`;
  },

  verifySignature(key, exp, sig) {
    const expNum = Number(exp);
    if (!key || !sig || !Number.isFinite(expNum) || expNum < Date.now() / 1000) return false;
    const expected = Buffer.from(sign(key, expNum));
    const given = Buffer.from(String(sig));
    return expected.length === given.length && crypto.timingSafeEqual(expected, given);
  },
};
