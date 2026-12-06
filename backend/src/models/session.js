const { Schema, model } = require("mongoose");
const plugin = require("./_plugin");

const schema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  familyId: { type: String, required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  remember: { type: Boolean, default: false },
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
  usedAt: Date,
  revokedAt: Date,
  userAgent: String,
  ip: String,
});
schema.plugin(plugin);
module.exports = model("Session", schema);
