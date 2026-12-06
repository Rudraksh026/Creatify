const env = require("../config/env");

const NAME = "creatify_rt";
const base = { httpOnly: true, secure: env.COOKIE_SECURE, sameSite: env.COOKIE_SAMESITE, path: "/api/v1/auth" };

const setRefreshCookie = (res, token, maxAgeMs) => res.cookie(NAME, token, { ...base, maxAge: maxAgeMs });
const clearRefreshCookie = (res) => res.clearCookie(NAME, base);
const readRefreshCookie = (req) => req.cookies?.[NAME];

module.exports = { setRefreshCookie, clearRefreshCookie, readRefreshCookie };
