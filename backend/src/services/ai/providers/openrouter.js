const env = require("../../../config/env");
const { ProviderError } = require("../errors");

const base = env.OPENROUTER_BASE_URL.replace(/\/$/, "");
const POLICY = /safety|policy|moderation|blocked|prohibited|not allowed|violat|nsfw|sensitive/i;

async function call(path, { method = "GET", body, timeoutMs = env.AI_REQUEST_TIMEOUT_SECONDS * 1000, binary = false } = {}) {
  let res;
  try {
    res = await fetch(`${base}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": env.FRONTEND_URL,
        "X-Title": "Creatify",
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(timeoutMs),
      redirect: "follow",
    });
  } catch (err) {
    throw new ProviderError(err.name === "TimeoutError" ? "timeout" : "provider_error", `Network error calling provider: ${err.message}`);
  }
  if (!res.ok) throw await toProviderError(res);
  return binary ? Buffer.from(await res.arrayBuffer()) : res.json();
}

async function toProviderError(res) {
  let detail = "";
  try {
    const j = await res.json();
    detail = j?.error?.message || j?.message || JSON.stringify(j).slice(0, 300);
  } catch {
    /* no body */
  }
  const msg = `Provider returned ${res.status}${detail ? `: ${detail}` : ""}`;
  if (res.status === 401 || res.status === 403) return new ProviderError("provider_auth", msg, { status: res.status });
  if (res.status === 402) return new ProviderError("provider_credits", msg, { status: res.status });
  if (res.status === 408) return new ProviderError("timeout", msg, { status: res.status });
  if (res.status === 429) return new ProviderError("rate_limited", msg, { status: res.status });
  if (res.status >= 500) return new ProviderError("provider_error", msg, { status: res.status });
  return new ProviderError(POLICY.test(detail) ? "content_policy" : "validation", msg, { status: res.status });
}

const dataUrl = (ref) => `data:${ref.mime};base64,${ref.buffer.toString("base64")}`;

async function fetchImageUrl(url) {
  const u = new URL(url);
  const host = u.hostname;
  // Output links come from the provider. Only public https links are followed.
  if (u.protocol !== "https:" || /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host) || host.endsWith(".internal")) {
    throw new ProviderError("provider_error", "The provider returned an unsafe image link.");
  }
  let res;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(60000) });
  } catch (err) {
    throw new ProviderError("provider_error", `Could not download the generated image: ${err.message}`);
  }
  if (!res.ok) throw new ProviderError("provider_error", `Could not download the generated image (${res.status}).`);
  return Buffer.from(await res.arrayBuffer());
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    const m = String(text).match(/\{[\s\S]*\}/);
    if (m) {
      try {
        return JSON.parse(m[0]);
      } catch {
        /* fall through */
      }
    }
  }
  throw new ProviderError("provider_error", "The AI model did not return valid JSON.");
}

async function chatJson(model, content) {
  const j = await call("/chat/completions", { method: "POST", body: { model, messages: [{ role: "user", content }], temperature: 0.4 } });
  const text = j?.choices?.[0]?.message?.content;
  if (!text) throw new ProviderError("provider_error", "The AI model returned an empty answer.");
  return { data: parseJson(typeof text === "string" ? text : text.map?.((p) => p.text ?? "").join("")), cost: j?.usage?.cost };
}

module.exports = {
  name: "openrouter",
  isMock: false,

  /** Product photo to ad images. One request per image, so a single failure does not lose the others. */
  async generateImages({ model, prompt, aspectRatio, count, reference }) {
    const one = async () => {
      const j = await call("/images", {
        method: "POST",
        body: {
          model,
          prompt,
          aspect_ratio: aspectRatio,
          input_references: [{ type: "image_url", image_url: { url: dataUrl(reference) } }],
          response_format: "b64_json",
        },
      });
      const item = j?.data?.[0];
      if (!item) throw new ProviderError("provider_error", "The provider returned no image.");
      const buffer = item.b64_json ? Buffer.from(item.b64_json, "base64") : await fetchImageUrl(item.url);
      return { buffer, cost: j?.usage?.cost };
    };
    const settled = await Promise.allSettled(Array.from({ length: count }, one));
    const images = settled.filter((s) => s.status === "fulfilled").map((s) => s.value);
    const failures = settled.filter((s) => s.status === "rejected").map((s) => s.reason);
    if (!images.length) throw failures.find((f) => !f.retryable) || failures[0];
    return { images: images.map((i) => i.buffer), cost: images.reduce((s, i) => s + (i.cost || 0), 0) || undefined, failedCount: failures.length };
  },

  async analyze({ model, reference, instruction }) {
    return chatJson(model, [
      { type: "text", text: instruction },
      { type: "image_url", image_url: { url: dataUrl(reference) } },
    ]);
  },

  async suggest({ model, reference, instruction }) {
    return chatJson(model, [
      { type: "text", text: instruction },
      { type: "image_url", image_url: { url: dataUrl(reference) } },
    ]);
  },

  async submitVideo({ model, prompt, duration, aspectRatio, reference }) {
    const j = await call("/videos", {
      method: "POST",
      body: {
        model,
        prompt,
        duration,
        aspect_ratio: aspectRatio,
        frame_images: [{ type: "image_url", image_url: { url: dataUrl(reference) }, frame_type: "first_frame" }],
      },
    });
    if (!j?.id) throw new ProviderError("provider_error", "The provider did not return a job id.");
    return { taskId: j.id };
  },

  async getVideoStatus(taskId) {
    const j = await call(`/videos/${encodeURIComponent(taskId)}`);
    const map = { pending: "queued", in_progress: "processing", completed: "completed", failed: "failed", cancelled: "failed", expired: "failed" };
    let progress = typeof j.progress === "number" ? j.progress : undefined;
    if (progress !== undefined) progress = Math.round(Math.min(100, Math.max(0, progress <= 1 ? progress * 100 : progress)));
    return { state: map[j.status] || "processing", progress, error: j.error, cost: j?.usage?.cost, hasOutput: !!(j.unsigned_urls?.length || j.urls?.length) };
  },

  async downloadVideo(taskId) {
    return call(`/videos/${encodeURIComponent(taskId)}/content?index=0`, { binary: true, timeoutMs: 5 * 60 * 1000 });
  },
};
