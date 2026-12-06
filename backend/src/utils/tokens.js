const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");
const env = require("../config/env");

const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString("base64url");
const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");

const signAccessToken = (user) =>
  jwt.sign({ sub: String(user._id), role: user.role }, env.JWT_ACCESS_SECRET, { expiresIn: env.ACCESS_TOKEN_TTL, algorithm: "HS256" });

const verifyAccessToken = (token) => jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ["HS256"] });

module.exports = { randomToken, sha256, signAccessToken, verifyAccessToken };
