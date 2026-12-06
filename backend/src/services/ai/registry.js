const env = require("../../config/env");

const impls = { mock: () => require("./providers/mock"), openrouter: () => require("./providers/openrouter") };

const config = {
  image: { provider: env.AI_IMAGE_PROVIDER, model: env.AI_IMAGE_MODEL },
  video: { provider: env.AI_VIDEO_PROVIDER, model: env.AI_VIDEO_MODEL },
  analysis: { provider: env.AI_ANALYSIS_PROVIDER, model: env.AI_ANALYSIS_MODEL },
};

/** The adapter for a job type, chosen by configuration. Adding a provider means adding one file here. */
function get(kind) {
  const { provider, model } = config[kind];
  const impl = impls[provider]();
  return { impl, name: provider, model: provider === "mock" ? "demo" : model, isMock: impl.isMock };
}

const describe = (kind) => {
  const { name, model, isMock } = get(kind);
  return { name, model, isMock };
};

module.exports = { get, describe, config };
