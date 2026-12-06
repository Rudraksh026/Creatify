// Creates a development admin and a demo user. Never run this against production data.
require("dotenv").config();
const bcrypt = require("bcryptjs");
const env = require("../src/config/env");
const { connectDb, mongoose } = require("../src/config/db");
const { User } = require("../src/models");

async function main() {
  if (env.IS_PROD && process.env.ALLOW_SEED !== "true") {
    console.error("Refusing to seed in production. Create the admin account through a controlled procedure instead.");
    process.exit(1);
  }
  await connectDb();
  const users = [
    { name: "Creatify Admin", email: "admin@creatify.app", role: "admin", password: process.env.SEED_ADMIN_PASSWORD || "Admin@12345" },
    { name: "Demo User", email: "demo@creatify.app", role: "user", password: process.env.SEED_USER_PASSWORD || "Demo@12345" },
  ];
  for (const u of users) {
    const exists = await User.findOne({ email: u.email });
    if (exists) {
      console.log(`exists   ${u.email}`);
      continue;
    }
    await User.create({ name: u.name, email: u.email, role: u.role, passwordHash: await bcrypt.hash(u.password, env.BCRYPT_COST) });
    console.log(`created  ${u.email}  password: ${u.password}`);
  }
  await mongoose.disconnect();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
