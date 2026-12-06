const ok = (res, data, message = "OK", status = 200) => res.status(status).json({ success: true, message, data });

const page = (res, items, { page, pageSize, total }, message = "OK") =>
  res.json({ success: true, message, data: { items, page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) } });

module.exports = { ok, page };
