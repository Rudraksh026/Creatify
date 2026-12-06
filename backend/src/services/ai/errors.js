// One error type for every provider, so the rest of the app never sees provider-specific shapes.
const USER_MESSAGES = {
  content_policy: "The AI provider refused this prompt or image. Try describing the product and scene differently.",
  validation: "The AI provider could not use these settings. Try a different style, ratio, or duration.",
  provider_auth: "The AI provider rejected our credentials. Please contact support.",
  provider_credits: "The AI provider account is out of credits. Please contact support.",
  rate_limited: "The AI provider is busy right now. Try again in a moment.",
  timeout: "The AI provider took too long to respond. Try again.",
  provider_error: "The AI provider had a problem. Try again in a moment.",
  internal: "Something went wrong on our side. Try again, or contact support with the request ID.",
};

const RETRYABLE = new Set(["rate_limited", "timeout", "provider_error"]);

class ProviderError extends Error {
  constructor(klass, detail, { status } = {}) {
    super(detail || USER_MESSAGES[klass]);
    this.klass = klass;
    this.status = status;
    this.retryable = RETRYABLE.has(klass);
    this.userMessage = USER_MESSAGES[klass] || USER_MESSAGES.internal;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Retries only errors that are safe to repeat. Never used after a provider has accepted a video job. */
async function withRetry(fn, { attempts = 3, baseMs = 1500 } = {}) {
  let last;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      last = err;
      if (!(err instanceof ProviderError) || !err.retryable || i === attempts - 1) throw err;
      await sleep(baseMs * 2 ** i);
    }
  }
  throw last;
}

module.exports = { ProviderError, USER_MESSAGES, withRetry, sleep };
