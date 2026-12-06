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

const app = express();
app.disable("x-powered-by");
// Behind a proxy or load balancer, set TRUST_PROXY so rate limits see the real client address.
if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);

app.use(requestId);
app.use(helmet());
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    exposedHeaders: ["X-Request-Id", "Retry-After"],
  }),
);
if (env.NODE_ENV !== "test") {
  morgan.token("id", (req) => req.id);
  app.use(morgan(":id :method :url :status :response-time ms"));
}
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.get("/health", misc.health);
app.get("/ready", misc.ready);
app.use("/api/v1", general, routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
