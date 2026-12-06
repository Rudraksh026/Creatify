const bcrypt = require("bcryptjs");
const env = require("../config/env");
const { User, Session } = require("../models");
const { AppError, E } = require("../utils/app-error");
const { randomToken, sha256, signAccessToken } = require("../utils/tokens");
const { createNotification } = require("./notification.service");
const { sendPasswordReset } = require("./mail.service");

const DAY = 24 * 60 * 60 * 1000;
// Compared against when the email is unknown so response time does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync("creatify-timing-guard", env.BCRYPT_COST);

async function issueSession(user, { remember = false, familyId, ip, userAgent }) {
  const refreshToken = randomToken(48);
  const days = remember ? env.REFRESH_TTL_DAYS_REMEMBER : env.REFRESH_TTL_DAYS;
  const family = familyId || randomToken(12);
  await Session.create({
    userId: user._id,
    familyId: family,
    tokenHash: sha256(refreshToken),
    remember,
    expiresAt: new Date(Date.now() + days * DAY),
    ip,
    userAgent: String(userAgent || "").slice(0, 200),
  });
  return { accessToken: signAccessToken(user), refreshToken, maxAgeMs: days * DAY, familyId: family };
}

async function register({ name, email, password }, ctx) {
  if (await User.exists({ email })) throw E.conflict("EMAIL_TAKEN", "An account with this email already exists. Try signing in.");
  const passwordHash = await bcrypt.hash(password, env.BCRYPT_COST);
  let user;
  try {
    user = await User.create({ name, email, passwordHash });
  } catch (err) {
    if (err.code === 11000) throw E.conflict("EMAIL_TAKEN", "An account with this email already exists. Try signing in.");
    throw err;
  }
  await createNotification(user._id, "welcome", "Welcome to Creatify. Create a project to get started.", { kind: "project" });
  const session = await issueSession(user, { remember: false, ...ctx });
  return { user, session };
}

async function login({ email, password, rememberMe }, ctx) {
  const user = await User.findOne({ email }).select("+passwordHash");
  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) throw E.invalidCredentials();
  if (user.status === "suspended") throw E.suspended();
  user.lastActiveAt = new Date();
  await user.save();
  const session = await issueSession(user, { remember: rememberMe, ...ctx });
  return { user, session };
}

async function revokeFamily(familyId) {
  await Session.updateMany({ familyId, revokedAt: null }, { $set: { revokedAt: new Date() } });
}

/** Rotates the refresh token. Presenting an already-used token ends the whole session family. */
async function refresh(rawToken, ctx) {
  if (!rawToken) throw E.sessionInvalid();
  const session = await Session.findOne({ tokenHash: sha256(rawToken) });
  const now = new Date();
  if (!session || session.revokedAt || session.expiresAt < now) throw E.sessionInvalid();

  if (session.usedAt) {
    // A short leeway tolerates two tabs refreshing at the same moment. Anything later is reuse.
    const ageSeconds = (now - session.usedAt) / 1000;
    if (ageSeconds > env.REFRESH_REUSE_LEEWAY_SECONDS) {
      await revokeFamily(session.familyId);
      throw E.sessionInvalid();
    }
  }

  const user = await User.findById(session.userId);
  if (!user) throw E.sessionInvalid();
  if (user.status === "suspended") {
    await revokeFamily(session.familyId);
    throw E.suspended();
  }

  if (!session.usedAt) {
    session.usedAt = now;
    await session.save();
  }
  user.lastActiveAt = now;
  await user.save();
  const next = await issueSession(user, { remember: session.remember, familyId: session.familyId, ...ctx });
  return { user, session: next };
}

async function logout(rawToken) {
  if (!rawToken) return;
  const session = await Session.findOne({ tokenHash: sha256(rawToken) });
  if (session) await revokeFamily(session.familyId);
}

async function familyIdFor(rawToken) {
  if (!rawToken) return null;
  const session = await Session.findOne({ tokenHash: sha256(rawToken) });
  return session?.familyId ?? null;
}

async function forgotPassword(email) {
  const user = await User.findOne({ email, status: "active" });
  if (!user) return; // The caller always shows the same message.
  const token = randomToken(32);
  user.passwordReset = { tokenHash: sha256(token), expiresAt: new Date(Date.now() + 15 * 60 * 1000) };
  await user.save();
  await sendPasswordReset(user.email, `${env.FRONTEND_URL}/reset-password?token=${token}`);
}

async function resetPassword({ token, password }) {
  const user = await User.findOne({ "passwordReset.tokenHash": sha256(token) }).select("+passwordReset +passwordHash");
  const r = user?.passwordReset;
  if (!user || !r || r.usedAt || !r.expiresAt || r.expiresAt < new Date()) {
    throw new AppError(400, "INVALID_RESET_TOKEN", "This reset link is invalid or has expired. Request a new one.");
  }
  user.passwordHash = await bcrypt.hash(password, env.BCRYPT_COST);
  user.passwordReset = { tokenHash: r.tokenHash, expiresAt: r.expiresAt, usedAt: new Date() };
  await user.save();
  await Session.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
}

module.exports = { register, login, refresh, logout, familyIdFor, forgotPassword, resetPassword, issueSession, revokeFamily };
