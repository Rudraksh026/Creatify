const { randomBytes } = require("node:crypto");
console.log(`JWT_ACCESS_SECRET=${randomBytes(48).toString("base64url")}`);
console.log(`FILE_URL_SECRET=${randomBytes(48).toString("base64url")}`);
