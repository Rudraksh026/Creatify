const nodemailer = require("nodemailer");
const env = require("../config/env");

let transport;
function getTransport() {
  if (transport) return transport;
  transport = env.SMTP_HOST
    ? nodemailer.createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT, auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined })
    : null;
  return transport;
}

async function sendMail({ to, subject, text }) {
  const t = getTransport();
  if (!t) {
    // No SMTP configured: print the message so development works without an email service.
    console.log(`\n[mail:dev] To: ${to}\n[mail:dev] Subject: ${subject}\n[mail:dev] ${text}\n`);
    return;
  }
  await t.sendMail({ from: env.MAIL_FROM, to, subject, text });
}

async function sendPasswordReset(to, link) {
  await sendMail({
    to,
    subject: "Reset your Creatify password",
    text: `We received a request to reset your Creatify password.\n\nOpen this link within 15 minutes:\n${link}\n\nIf you did not ask for this, you can ignore this email.`,
  });
}

module.exports = { sendPasswordReset };
