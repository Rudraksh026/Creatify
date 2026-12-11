
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");

const env = require("./config/env");
const requestId = require("./middleware/request-id");
const { general } = require("./middleware/rate-limit");
const { notFound, errorHandler } = require("./middleware/error-handler");
const routes = require("./routes");
const misc = require("./controllers/misc.controller");
const { connectDb } = require("./config/db");

const app = express();

app.disable("x-powered-by");

// Trust the Vercel reverse proxy.
if (process.env.TRUST_PROXY) {
  app.set(
    "trust proxy",
    Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY
  );
}

app.use(requestId);
app.use(helmet());

app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Requested-With",
    ],
    exposedHeaders: ["X-Request-Id", "Retry-After"],
  })
);

if (env.NODE_ENV !== "test") {
  morgan.token("id", (req) => req.id);
  app.use(morgan(":id :method :url :status :response-time ms"));
}

app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

// Health check: does not require MongoDB.
app.get("/health", misc.health);

// Readiness check: checks application/database readiness.
app.get("/ready", misc.ready);

// IMPORTANT: Connect MongoDB before processing API requests.
app.use("/api/v1", async (req, res, next) => {
  try {
    await connectDb();
    next();
  } catch (error) {
    next(error);
  }
});

// API routes
app.use("/api/v1", general, routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;