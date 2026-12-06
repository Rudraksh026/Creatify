const env = require("./config/env");
const { connectDb, mongoose } = require("./config/db");
const models = require("./models");
const storage = require("./services/storage");
const runner = require("./services/ai/runner");
const app = require("./app");

async function main() {
  await connectDb();
  // Build indexes at start-up so unique rules (email, request key) are always enforced.
  await Promise.all(Object.values(models).map((m) => m.init().catch((e) => console.warn(`[db] index warning for ${m.modelName}: ${e.message}`))));
  await storage.ping();
  await runner.recover();

  const server = app.listen(env.PORT, () => console.log(`Creatify API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`));

  const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

process.on("unhandledRejection", (err) => {
  console.error("Unhandled rejection", err);
  process.exit(1);
});

main().catch((err) => {
  console.error("Failed to start:", err.message);
  process.exit(1);
});
