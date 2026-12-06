const { E } = require("../utils/app-error");

// Rejects operator-style keys such as {"$gt": ""} so request data can never become a query operator.
function assertNoOperators(value, path = "") {
  if (Array.isArray(value)) return value.forEach((v, i) => assertNoOperators(v, `${path}[${i}]`));
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith("$") || k.includes(".")) throw E.validation("The request contains an invalid field name.");
      assertNoOperators(v, path ? `${path}.${k}` : k);
    }
  }
}

function fieldErrors(zodError) {
  const fields = {};
  for (const issue of zodError.issues) {
    const key = issue.path.join(".") || "_";
    if (!fields[key]) fields[key] = issue.message;
  }
  return fields;
}

/** validate({ body, query, params }) with zod schemas. Parsed query and params land on req.valid. */
module.exports = (schemas) => (req, _res, next) => {
  assertNoOperators(req.body);
  req.valid = {};
  for (const part of ["body", "query", "params"]) {
    if (!schemas[part]) continue;
    const result = schemas[part].safeParse(req[part] ?? {});
    if (!result.success) throw E.validation("Please check the highlighted fields.", fieldErrors(result.error));
    if (part === "body") req.body = result.data;
    else req.valid[part] = result.data;
  }
  next();
};
