require("dotenv").config({ quiet: true });
const { z } = require("zod");

const bool = (def) => z.enum(["true", "false"]).default(def ? "true" : "false").transform((v) => v === "true");
const int = (def) => z.coerce.number().int().default(def);

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: int(5000),
  API_PUBLIC_URL: z.string().default("http://localhost:5000"),
  FRONTEND_URL: z.string().default("http://localhost:3000"),
  MONGODB_URI: z.string().default("mongodb://127.0.0.1:27017/creatify"),

  JWT_ACCESS_SECRET: z.string().min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
  FILE_URL_SECRET: z.string().min(32, "FILE_URL_SECRET must be at least 32 characters"),
  ACCESS_TOKEN_TTL: z.string().default("15m"),
  REFRESH_TTL_DAYS: int(7),
  REFRESH_TTL_DAYS_REMEMBER: int(30),
  REFRESH_REUSE_LEEWAY_SECONDS: int(10),
  BCRYPT_COST: int(12),
  COOKIE_SAMESITE: z.enum(["lax", "strict", "none"]).default("lax"),
  COOKIE_SECURE: z.enum(["true", "false"]).optional(),

  MAX_UPLOAD_MB: int(10),
  MAX_FILES_PER_UPLOAD: int(5),
  MAX_ASSETS_PER_PROJECT: int(50),
  MAX_STORAGE_MB_PER_USER: int(500),
  STORAGE_PROVIDER: z.enum(["local"]).default("local"),
  UPLOAD_DIR: z.string().default("./uploads"),
  SIGNED_URL_TTL_SECONDS: int(3600),

  AI_DAILY_IMAGE_LIMIT: int(20),
  AI_DAILY_VIDEO_LIMIT: int(5),
  AI_DAILY_ANALYSIS_LIMIT: int(20),
  MAX_CONCURRENT_GENERATIONS: int(3),

  RATE_LIMIT_ENABLED: bool(true),
  RATE_LIMIT_MAX: int(600),
  AUTH_RATE_LIMIT_MAX: int(10),
  AUTH_RATE_LIMIT_WINDOW_MIN: int(15),

  // AI providers (Phase 3). "mock" produces clearly labelled demo output and needs no key.
  AI_AUTORUN: bool(true),
  AI_IMAGE_PROVIDER: z.enum(["mock", "openrouter"]).default("mock"),
  AI_VIDEO_PROVIDER: z.enum(["mock", "openrouter"]).default("mock"),
  AI_ANALYSIS_PROVIDER: z.enum(["mock", "openrouter"]).default("mock"),
  AI_IMAGE_MODEL: z.string().optional(),
  AI_VIDEO_MODEL: z.string().optional(),
  AI_ANALYSIS_MODEL: z.string().optional(),
  OPENROUTER_API_KEY: z.string().optional(),
  OPENROUTER_BASE_URL: z.string().default("https://openrouter.ai/api/v1"),
  AI_VIDEO_DURATIONS: z.string().default("5,8,10"),
  AI_VIDEO_ASPECTS: z.string().default("16:9,9:16,1:1"),
  AI_VIDEO_POLL_SECONDS: int(10),
  AI_VIDEO_TIMEOUT_MINUTES: int(15),
  AI_REQUEST_TIMEOUT_SECONDS: int(180),
  AI_PROVIDER_MAX_ATTEMPTS: int(3),
  AI_WORKER_CONCURRENCY: int(2),

  MAIL_FROM: z.string().default("Creatify <no-reply@creatify.local>"),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: int(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const lines = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
  console.error(`\nInvalid environment configuration:\n${lines}\n\nCopy .env.example to .env and fill in the values.\n`);
  process.exit(1);
}

const env = parsed.data;
env.IS_PROD = env.NODE_ENV === "production";
env.COOKIE_SECURE = env.COOKIE_SECURE ? env.COOKIE_SECURE === "true" : env.IS_PROD;
if (env.COOKIE_SAMESITE === "none" && !env.COOKIE_SECURE) {
  console.error("COOKIE_SAMESITE=none requires COOKIE_SECURE=true");
  process.exit(1);
}
if (env.IS_PROD && /change-me|dev-only/i.test(env.JWT_ACCESS_SECRET + env.FILE_URL_SECRET)) {
  console.error("Refusing to start in production with placeholder secrets.");
  process.exit(1);
}

env.AI_VIDEO_DURATION_LIST = env.AI_VIDEO_DURATIONS.split(",").map((n) => Number(n.trim())).filter(Boolean);
env.AI_VIDEO_ASPECT_LIST = env.AI_VIDEO_ASPECTS.split(",").map((a) => a.trim()).filter(Boolean);

// A provider set to openrouter needs a key and a model. Fail at start-up, not on the first request.
const needs = [
  ["AI_IMAGE_PROVIDER", "AI_IMAGE_MODEL"],
  ["AI_VIDEO_PROVIDER", "AI_VIDEO_MODEL"],
  ["AI_ANALYSIS_PROVIDER", "AI_ANALYSIS_MODEL"],
];
const problems = [];
for (const [prov, model] of needs) {
  if (env[prov] === "openrouter") {
    if (!env.OPENROUTER_API_KEY) problems.push(`${prov}=openrouter needs OPENROUTER_API_KEY`);
    if (!env[model]) problems.push(`${prov}=openrouter needs ${model} (run: npm run ai:models to see the choices)`);
  }
}
if (problems.length) {
  console.error(`\nAI configuration problem:\n${problems.map((p) => `  - ${p}`).join("\n")}\n`);
  process.exit(1);
}

module.exports = env;
