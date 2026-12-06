const { Schema, model } = require("mongoose");
const plugin = require("./_plugin");

const schema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  type: { type: String, enum: ["welcome", "generation_completed", "generation_failed", "limit_near", "limit_reached"], required: true },
  message: { type: String, required: true },
  target: { kind: String, id: String },
  readAt: Date,
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
});
schema.index({ userId: 1, readAt: 1, createdAt: -1 });
schema.plugin(plugin);
module.exports = model("Notification", schema);
