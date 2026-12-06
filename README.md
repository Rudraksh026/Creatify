# Creatify

**Create. Transform. Advertise.**
Turn ordinary product images into extraordinary advertising creatives with the power of AI.

## Status

| Phase | Scope | Status |
|---|---|---|
| 1 | Frontend foundation and UI | Done |
| 2 | Express and MongoDB backend, real authentication, projects, assets, and the frontend connected to it | Done |
| **3** | **AI integration through OpenRouter: product analysis, prompt ideas, image and video generation, with a labelled demo mode** | **Done (this version)** |
| 4 | Cloud storage, queues, live progress | Planned |
| 5 | Security audit, tests, deployment | Planned |

AI runs in one of two modes, chosen in `backend/.env`:

- **Demo mode (default).** No key needed. Results are placeholders built from your own photo and are labelled "Demo output" everywhere.
- **Real AI through OpenRouter.** One API key covers analysis, images, and video. See "Use real AI" below.

## Run it

You need Node.js 20 or newer and a MongoDB database. Pick one:

- **MongoDB Atlas (free, no install).** Create a free cluster, add a database user, allow your IP, and put the connection string in `backend/.env` as `MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/creatify` (URL-encode special characters in the password).
- **Docker.** Start Docker Desktop first and wait for "Engine running", then `docker compose up -d`. If you see "failed to connect to the docker API", Docker Desktop is not running.
- **MongoDB Community Server** installed as a Windows service. The default `MONGODB_URI` then works as it is.

```bash
# 1. Database: Atlas needs nothing here. With Docker:
docker compose up -d

# 2. Backend, in one terminal
cd backend
cp .env.example .env
npm install
npm run seed          # optional demo accounts
npm run dev           # http://localhost:5000

# 3. Frontend, in another terminal
cd frontend
cp .env.example .env.local
npm install
npm run dev           # http://localhost:3000
```

Open http://localhost:3000, create an account (or use the seeded `demo@creatify.app` / `Demo@12345`), then create a project, upload a product photo, and try the Image Studio.

## Use real AI (OpenRouter)

1. Create an API key at https://openrouter.ai/keys and add some credits.
2. See which models you can use: `cd backend && npm run ai:models` (add a word to filter, for example `npm run ai:models -- gemini`). Check each model's price on openrouter.ai. Video can be charged per second.
3. Edit `backend/.env`:
   ```
   AI_IMAGE_PROVIDER=openrouter
   AI_VIDEO_PROVIDER=openrouter
   AI_ANALYSIS_PROVIDER=openrouter
   OPENROUTER_API_KEY=sk-or-...
   AI_IMAGE_MODEL=<an image model that accepts a reference image>
   AI_VIDEO_MODEL=<an image-to-video model>
   AI_ANALYSIS_MODEL=<a vision chat model>
   AI_VIDEO_DURATIONS=<seconds your video model supports, e.g. 5,8,10>
   AI_VIDEO_ASPECTS=<ratios your video model supports>
   ```
4. Restart the backend. The "Demo mode" notice disappears from the studios.

You can switch one feature at a time. For example, keep video on `mock` while you try real images.

Protect your spending with the daily limits in `.env` (`AI_DAILY_IMAGE_LIMIT`, `AI_DAILY_VIDEO_LIMIT`, `AI_DAILY_ANALYSIS_LIMIT`).

Password reset emails are printed in the backend terminal unless SMTP is configured.

## What works now

- Register, sign in, stay signed in across reloads, sign out, forgot and reset password, change password
- Protected pages with a return to the page you asked for
- Projects: create, rename, change status, delete, search, filter, sort, paginate
- Uploads (JPG, PNG, WebP) with real validation, thumbnails, signed links, download, delete, storage quota
- Media Library with tabs, search, project filter, sort, select, bulk delete
- Product analysis (editable) and prompt ideas
- Image and Video Studio generation with live status, results saved to the project, retry, cancel, daily limits, duplicate protection, and recovery if the server restarts during a video job
- Dashboard numbers, recent projects and activity from real data
- Notifications, global search, settings (profile, password, usage, preferences, delete account)

## What changed in the frontend

| Area | Phase 1 | Phase 2 |
|---|---|---|
| Data | Demo data in the browser | Calls to the API through `src/lib/api.ts` and `src/services/` |
| Server state | Local stores | TanStack Query (`src/hooks/queries.ts`) |
| Auth | Forms only | `AuthProvider`, route guards, token refresh |
| Studios | Simulated results | Real generation with live status and results (demo or OpenRouter) |
| Demo images | Used as data | Only decorative artwork on the sign-in and dashboard screens |

## Repository layout

```
creatify/
├── backend/      Express API (see backend/README.md)
├── frontend/     Next.js app (see frontend/README.md)
├── docs/         API.md, ARCHITECTURE.md
└── docker-compose.yml   local MongoDB
```

## Testing

With the backend running:

```bash
cd backend
# Accounts, uploads, access control, limits (start the API with AI_AUTORUN=false and REFRESH_REUSE_LEEWAY_SECONDS=1)
npm run smoke
# AI features in demo mode (start the API normally)
MODE=mock npm run smoke:ai
# AI features through the OpenRouter code path, using a local stand-in server
npm run fake:openrouter      # in another terminal
# start the API with AI_*_PROVIDER=openrouter, OPENROUTER_API_KEY=test-key,
# OPENROUTER_BASE_URL=http://localhost:5055/api/v1, models test/image test/video test/vision,
# AI_VIDEO_POLL_SECONDS=1, AI_DAILY_ANALYSIS_LIMIT=4, then:
MODE=openrouter npm run smoke:ai
```

These cover sign in, token rotation, uploads, signed links, limits, access control between users, analysis, image and video generation, retries, policy refusals, failed jobs, duplicate protection, and range requests for video.

**Not tested with a real key.** The OpenRouter adapter follows OpenRouter's published API and passes against a stand-in server that mimics it, but it has not been run against OpenRouter itself. Try one image first and check the cost.

## Known limitations

- Generation runs inside the API process. A restart resumes video jobs but fails image jobs that were mid-flight. Queues and workers come in Phase 4.
- Generated files are downloaded fully into memory before saving, which is fine for short clips.
- Files are stored on the API server's disk. Cloud storage is Phase 4, and local disk is not suitable for most hosting platforms.
- Status updates use polling (every few seconds while a job runs). Live push arrives with Phase 4.
- There are no admin screens yet. The `admin` role exists and the seed creates one.
- Email verification is not included.
- Automated unit and browser test suites are part of Phase 5. The smoke test is the Phase 2 check.
