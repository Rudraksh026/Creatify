const sharp = require("sharp");

/** Shrinks the source photo before sending it to a provider. Keeps cost and upload time down. */
async function prepareReference(buffer) {
  const out = await sharp(buffer).rotate().resize(2048, 2048, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 90 }).toBuffer();
  return { buffer: out, mime: "image/jpeg" };
}

module.exports = { prepareReference };
