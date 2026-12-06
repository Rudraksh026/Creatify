# Creatify API (Phase 2)

Base URL: `http://localhost:5000/api/v1`. All bodies are JSON unless noted.

**Response shape.** Success: `{ success: true, message, data }`. Lists add `items, page, pageSize, total, totalPages` inside `data`. Errors: `{ success: false, message, code, requestId, errors? }` where `errors` maps field names to messages.

**Authentication.** Send `Authorization: Bearer <accessToken>`. The refresh token is an httpOnly cookie (`creatify_rt`, path `/api/v1/auth`). The routes that use the cookie (`/auth/refresh`, `/auth/logout`) also require the header `X-Requested-With: creatify`.

## Auth

| Method | Path | Notes |
|---|---|---|
| POST | /auth/register | `name, email, password, confirmPassword`. Returns `user, accessToken` and sets the cookie. 409 `EMAIL_TAKEN` |
| POST | /auth/login | `email, password, rememberMe`. 401 `INVALID_CREDENTIALS`, 403 `ACCOUNT_SUSPENDED`, 429 `RATE_LIMITED` |
| POST | /auth/refresh | Cookie. Rotates the refresh token. Reuse of an old token ends the session (401 `SESSION_INVALID`) |
| POST | /auth/logout | Cookie. Revokes the session family |
| GET | /auth/me | Current user |
| POST | /auth/forgot-password | `email`. Always the same response |
| POST | /auth/reset-password | `token, password, confirmPassword`. 400 `INVALID_RESET_TOKEN` |

## Users

| Method | Path | Notes |
|---|---|---|
| GET / PATCH | /users/profile | PATCH accepts only `name` and `preferences` |
| PATCH | /users/change-password | `currentPassword, newPassword, confirmPassword`. Signs out other devices |
| GET | /users/usage | Daily image, video, analysis usage, storage, `resetsAt`, 30 day history |
| DELETE | /users/account | `{ confirmation: "DELETE" }`. Removes data and files |

## Projects

| Method | Path | Notes |
|---|---|---|
| POST | /projects | `name, description?, productName?` |
| GET | /projects | `page, pageSize, search, status, sort (updated, name, created)` |
| GET / PATCH / DELETE | /projects/:id | PATCH: `name, description, productName, status` |
| GET | /projects/:id/activity | Generation requests for the project |

## Assets (also mounted at /media)

| Method | Path | Notes |
|---|---|---|
| POST | /assets/upload | multipart: `projectId`, `files` (up to 5). JPG, PNG, WebP, checked by content. 413, 415 |
| GET | /assets | `category, projectId, search, from, to, sort, page, pageSize`. Includes `tabCounts` |
| GET | /assets/project/:id | Assets of one project |
| GET / DELETE | /assets/:id | |
| POST | /assets/delete | `{ ids: [...] }` |

Each asset includes signed, expiring links: `url`, `thumbnailUrl`, `downloadUrl`. They are served by `GET /files?k=&exp=&sig=` which needs no token because the signature is the permission.

## AI: analysis, prompts, generation

| Method | Path | Notes |
|---|---|---|
| GET | /ai/options | Active providers and models, `demoMode`, video durations and ratios the model accepts |
| POST | /ai/analyze | `{ assetId }`. Returns and saves category, description, colours, characteristics, suggested styles. Counts toward the daily analysis limit |
| PATCH | /assets/:id/analysis | Edit the saved analysis. `category, description, characteristics, colors, suggestedStyles` |
| POST | /ai/creative | `assetId, style, audience, objective, outputType`. Returns up to 3 prompt ideas |
| POST | /ai/images | `projectId, assetId, prompt, style, aspectRatio, outputs, requestKey`. Returns immediately with status `pending` |
| POST | /ai/videos | `projectId, assetId, prompt, style, aspectRatio, duration, requestKey` |
| GET | /ai/generations | `status (active, pending, ...), type, projectId, page` |
| GET | /ai/generations/:id, /ai/status/:id | Status, `stageLabel`, `progress` (only when the provider reports it), `errorMessage`, and `outputs` |
| POST | /ai/generations/:id/cancel | Only while pending. 409 `GENERATION_NOT_CANCELLABLE` |
| POST | /ai/generations/:id/regenerate | `requestKey` plus optional overrides. Used for "Try again" |

Status moves `pending`, `processing`, `completed` or `failed` (or `cancelled`). Outputs are saved as assets in the project and appear in the library. The same `requestKey` always returns the same generation. Limits: daily counts per type (429 `DAILY_LIMIT_REACHED`) and active requests (429 `TOO_MANY_ACTIVE`). Files are served from `/files` with byte-range support so video can seek.

## Other

| Method | Path | Notes |
|---|---|---|
| GET | /dashboard/stats, /dashboard/activity | |
| GET | /search?q= | Projects and media by name |
| GET | /notifications | Latest 20 and `unread` count |
| PATCH | /notifications/:id/read, POST /notifications/read-all | |
| GET | /health, /ready | Outside `/api/v1`. Ready checks database and storage |

## Error codes

`VALIDATION_ERROR` 422, `UNAUTHENTICATED` / `TOKEN_EXPIRED` / `INVALID_CREDENTIALS` / `SESSION_INVALID` 401, `FORBIDDEN` / `ACCOUNT_SUSPENDED` 403, `NOT_FOUND` 404 (also used for other users' data), `EMAIL_TAKEN` / `GENERATION_NOT_CANCELLABLE` 409, `FILE_TOO_LARGE` / `STORAGE_QUOTA_EXCEEDED` 413, `UNSUPPORTED_FILE_TYPE` 415, `RATE_LIMITED` / `DAILY_LIMIT_REACHED` / `TOO_MANY_ACTIVE` 429, `INTERNAL_ERROR` 500.
