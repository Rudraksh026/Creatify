// Detect the real image type from the first bytes, ignoring the file name and declared type.
function detectImageType(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: "image/png", ext: "png" };
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return { mime: "image/webp", ext: "webp" };
  return null;
}

const RATIOS = [
  ["1:1", 1],
  ["4:5", 0.8],
  ["9:16", 9 / 16],
  ["16:9", 16 / 9],
];

function nearestAspect(w, h) {
  if (!w || !h) return "1:1";
  const r = w / h;
  return RATIOS.reduce((best, cur) => (Math.abs(Math.log(cur[1] / r)) < Math.abs(Math.log(best[1] / r)) ? cur : best))[0];
}

function safeFileName(name) {
  const base = String(name || "image").split(/[\\/]/).pop();
  const clean = base.replace(/[^\w.\- ()]/g, "_").replace(/\.{2,}/g, ".").trim();
  return (clean || "image").slice(0, 120);
}

module.exports = { detectImageType, nearestAspect, safeFileName };
