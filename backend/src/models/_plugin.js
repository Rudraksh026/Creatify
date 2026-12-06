// Shared JSON shape: expose id, hide internals.
module.exports = function toJsonPlugin(schema) {
  schema.set("timestamps", true);
  schema.set("toJSON", {
    virtuals: true,
    versionKey: false,
    transform: (_doc, ret) => {
      ret.id = String(ret._id);
      delete ret._id;
      delete ret.passwordHash;
      delete ret.passwordReset;
      delete ret.tokenHash;
      return ret;
    },
  });
};
