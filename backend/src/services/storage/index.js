const env = require("../../config/env");

// Phase 4 adds cloud adapters here. The rest of the code only uses this interface.
const providers = { local: () => require("./local") };

module.exports = providers[env.STORAGE_PROVIDER]();
