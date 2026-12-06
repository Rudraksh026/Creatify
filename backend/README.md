# Creatify backend (Phase 3)

Express 5 and MongoDB (Mongoose). Authentication, projects, assets, AI analysis and generation (demo mode or OpenRouter), usage limits, notifications, dashboard data, and signed file delivery. Queues and cloud storage come in Phase 4.

## Run

```bash
cp .env.example .env        # the dev values work as they are
npm install
npm run seed                # optional: admin and demo user
npm run dev                 # http://localhost:5000
```

You need MongoDB. Either run `docker compose up -d` from the repository root, install MongoDB locally, or set `MONGODB_URI` to a MongoDB Atlas connection string.

Seed accounts (development only): `admin@creatify.app` / `Admin@12345` and `demo@creatify.app` / `Demo@12345`.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start with automatic restart |
| `npm start` | Start |
| `npm run seed` | Create the development accounts |
| `npm run smoke` | Accounts, uploads, access control, limits. Start the API with `AI_AUTORUN=false` |
| `npm run smoke:ai` | AI features (`MODE=mock` or `MODE=openrouter`) |
| `npm run fake:openrouter` | Local stand-in for OpenRouter, for tests without a key |
| `npm run ai:models` | List OpenRouter image and video models |
| `node scripts/gen-secrets.js` | Print strong secrets for production |

## Structure

```
src/
  config/        env validation (fails fast), database
  controllers/   read the request, call a service, shape the response
  middleware/    auth, validation, rate limits, errors, request id, CSRF header, upload
  models/        User, Session, Project, Asset, Generation, GeneratedMedia, UsageRecord, Notification
  routes/        URL wiring
  services/      business rules, storage/ (local adapter), mail, ai/ (registry, providers, prompts, runner, analysis)
  validators/    zod schemas
  utils/         errors, tokens, cookies, image checks
scripts/         seed, smoke-test, gen-secrets
```

## Security summary

- Passwords hashed with bcrypt (cost 12 by default). Rules enforced on client and server.
- Short-lived access token (15 min) plus an opaque refresh token in an httpOnly cookie, stored hashed, rotated on every use. Reusing an old token revokes the whole session. A 10 second leeway tolerates two tabs refreshing together.
- Refresh and logout need the `X-Requested-With: creatify` header, CORS allows only `FRONTEND_URL`, and cookies are `SameSite=Lax`.
- Every query for projects, assets, and generations filters by the signed-in user. Other users' items return 404.
- Uploads are checked by content (magic bytes), size, count, and storage quota. Stored under generated names.
- Files are served only through signed links that expire. Path traversal and tampering are rejected.
- Operator-style keys such as `$gt` are rejected, search text is escaped, and update routes accept only listed fields.
- Rate limits on all routes, and stricter limits on sign in, registration, reset, uploads, and generation.
- Errors never reveal stack traces. Every response carries an `X-Request-Id`.

## Notes

- `bcryptjs` (pure JavaScript) is used instead of native `bcrypt` so installs never need a compiler.
- The original upload is stored unchanged. Thumbnails are re-encoded (orientation fixed, location data dropped).
- TTL indexes (sessions, notifications) clean up expired records on real MongoDB.

## AI settings

`AI_IMAGE_PROVIDER`, `AI_VIDEO_PROVIDER`, and `AI_ANALYSIS_PROVIDER` are each `mock` (default, demo output) or `openrouter`. With `openrouter` you must also set `OPENROUTER_API_KEY` and the matching `AI_*_MODEL`. The server refuses to start with a clear message if something is missing. See `.env.example` for every option, and the repository README for the setup steps.

How a generation runs: the API saves a `pending` record and returns at once. The runner then calls the provider, saves each output as an asset in the project, records usage and cost, and creates a notification. Failed provider calls are retried only when that is safe. Video jobs save the provider's task id first, so a restart resumes polling instead of submitting again.
