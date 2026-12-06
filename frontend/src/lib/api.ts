/**
 * The single place that talks to the Express API. It adds the access token, refreshes it once when
 * it has expired, and turns every failure into an ApiError with a message that is safe to show.
 * The access token lives in memory only. The refresh token is an httpOnly cookie the browser sends.
 */
const BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  code: string;
  fields?: Record<string, string>;
  requestId?: string;
  retryAfterSeconds?: number;
  constructor(status: number, code: string, message: string, extra: Partial<ApiError> = {}) {
    super(message);
    this.status = status;
    this.code = code;
    Object.assign(this, extra);
  }
}

let accessToken: string | null = null;
let onSessionLost: (() => void) | null = null;
let refreshing: Promise<AuthResult | null> | null = null;

export interface AuthResult {
  user: import("@/types").User;
  accessToken: string;
}

export const setAccessToken = (t: string | null) => {
  accessToken = t;
};
export const registerSessionLostHandler = (fn: (() => void) | null) => {
  onSessionLost = fn;
};

async function parse(res: Response) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

function toError(res: Response, json: { message?: string; code?: string; errors?: Record<string, string>; requestId?: string; retryAfterSeconds?: number } | null) {
  return new ApiError(res.status, json?.code ?? "UNKNOWN", json?.message ?? "Something went wrong. Try again.", {
    fields: json?.errors,
    requestId: json?.requestId,
    retryAfterSeconds: json?.retryAfterSeconds,
  });
}

/** Asks the API for a new access token using the refresh cookie. Parallel callers share one request. */
export function refreshSession(): Promise<AuthResult | null> {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    try {
      const res = await fetch(`${BASE}/auth/refresh`, { method: "POST", credentials: "include", headers: { "X-Requested-With": "creatify" } });
      if (!res.ok) {
        setAccessToken(null);
        return null;
      }
      const json = await res.json();
      setAccessToken(json.data.accessToken);
      return json.data as AuthResult;
    } catch {
      return null;
    } finally {
      setTimeout(() => (refreshing = null), 0);
    }
  })();
  return refreshing;
}

interface Options {
  body?: unknown;
  form?: FormData;
  query?: Record<string, string | number | boolean | undefined | null>;
  auth?: boolean;
  cookie?: boolean;
}

async function request<T>(method: string, path: string, opts: Options = {}, retried = false): Promise<T> {
  const url = new URL(`${BASE}${path}`);
  Object.entries(opts.query ?? {}).forEach(([k, v]) => v !== undefined && v !== null && v !== "" && url.searchParams.set(k, String(v)));

  const headers: Record<string, string> = {};
  if (opts.auth !== false && accessToken) headers.Authorization = `Bearer ${accessToken}`;
  if (opts.cookie) headers["X-Requested-With"] = "creatify";
  let body: BodyInit | undefined;
  if (opts.form) body = opts.form;
  else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.body);
  }

  let res: Response;
  try {
    res = await fetch(url, { method, headers, body, credentials: "include" });
  } catch {
    throw new ApiError(0, "NETWORK", "Can not reach the server. Check your connection and try again.");
  }

  const json = await parse(res);
  if (res.ok) return (json?.data ?? null) as T;

  if (res.status === 401 && opts.auth !== false && !retried && ["TOKEN_EXPIRED", "UNAUTHENTICATED"].includes(json?.code)) {
    const fresh = await refreshSession();
    if (fresh) return request<T>(method, path, opts, true);
    onSessionLost?.();
  }
  if (res.status === 403 && json?.code === "ACCOUNT_SUSPENDED" && opts.auth !== false) onSessionLost?.();
  throw toError(res, json);
}

export const api = {
  get: <T>(path: string, query?: Options["query"]) => request<T>("GET", path, { query }),
  post: <T>(path: string, body?: unknown, o: Options = {}) => request<T>("POST", path, { ...o, body }),
  patch: <T>(path: string, body?: unknown) => request<T>("PATCH", path, { body }),
  delete: <T>(path: string, body?: unknown) => request<T>("DELETE", path, { body }),
  upload: <T>(path: string, form: FormData) => request<T>("POST", path, { form }),
  /** Public and cookie routes. They never send the access token. */
  public: <T>(path: string, body?: unknown, o: Options = {}) => request<T>("POST", path, { ...o, body, auth: false }),
};

/** Maps an API error to react-hook-form field names. Returns the message left over for a banner. */
export function applyFieldErrors(err: unknown, setError: (name: never, e: { message: string }) => void, map: Record<string, string> = {}) {
  if (!(err instanceof ApiError)) return "Something went wrong. Try again.";
  let used = false;
  Object.entries(err.fields ?? {}).forEach(([k, message]) => {
    setError((map[k] ?? k) as never, { message });
    used = true;
  });
  return used ? null : err.message;
}
