# Architecture notes

## Phase 2 decisions

| Topic | Decision | Why |
|---|---|---|
| Backend | Express 5, Mongoose, CommonJS | Required stack. Routes call controllers, controllers call services, services use models and adapters. |
| Validation | Zod on every route, plus a guard against `$` and `.` keys | Request data can never become a query operator. |
| Passwords | `bcryptjs`, cost 12 | Pure JavaScript, so installs never need a compiler. Same algorithm and cost as bcrypt. |
| Sessions | 15 minute JWT in memory, opaque refresh token in an httpOnly cookie | The refresh token is hashed in the database and rotated on every use. Reuse revokes the family. |
| Cookie routes | Require `X-Requested-With: creatify` | Cross-site forms cannot send the header. |
| Files | Storage adapter interface, local disk now | Cloud adapters (Phase 4) only add a file. Links are HMAC signed and expire. |
| Thumbnails | `sharp`, 480 px WebP | Grids never load full images. The original upload stays byte-identical. |
| Generation | Records only, status `pending`, provider `none` | Phase 3 adds adapters and workers. Request keys already prevent duplicates. |
| Limits | Daily image and video counts, 3 active requests, storage quota | Counted from generation records until usage records exist in Phase 3. |
| Frontend data | TanStack Query | Caching, refetch on focus, loading and error states with little code. |
| Frontend auth | In-memory token, session restored from the cookie | Nothing sensitive is stored in browser storage. |
| IDs of others' data | Respond 404, not 403 | Existence of other users' items is not revealed. |

## Phase 3 decisions

| Topic | Decision | Why |
|---|---|---|
| Provider | OpenRouter, behind an adapter (`services/ai/providers`) plus a `mock` adapter | One key for vision, images, and video. A new provider is one file and a config change. |
| Models | Set in `.env`, never in code | OpenRouter's catalogue and prices change. `npm run ai:models` lists the choices. |
| Images | One provider request per output, run together | One failure does not lose the others. Partial success still completes the generation. |
| Product accuracy | The reference photo is sent with every request, plus an instruction to keep shape, label, and logo | Accuracy of packaging is the main quality risk. Users are still reminded to check results. |
| Video | Submit, save the provider task id, poll, download | The saved task id lets the server resume after a restart without submitting twice. |
| Retries | Only network errors, timeouts, rate limits, and server errors, up to 3 attempts | Policy refusals, bad input, and auth or credit errors are never retried. This avoids duplicate charges. |
| Job runner | In the API process (`services/ai/runner.js`), concurrency limited | Isolated so Phase 4 can move it into a queue worker unchanged. |
| Model output | Parsed, trimmed, and filtered to expected fields | Text from a model is untrusted. Colours must be valid hex, styles must be known styles. |
| Mock mode | Builds images from the user's own photo, labelled "Demo output" | The whole flow can be developed and tested with no key or cost. |
| Video files | Real mp4 plays in a `<video>` element. Demo "video" is a poster played by the demo player | Never presents a placeholder as a real video. |
| Cost | Provider cost saved on a usage record when the provider reports it | Needed for admin cost views later. |

## Phase 1 decisions that still apply

Next.js App Router, Tailwind with CSS variable tokens, self-hosted fonts, React Hook Form with Zod, a custom modal with a focus trap, reduced motion support. Filled buttons use `#7C3AED` for readable contrast.

## Where each phase connects

| Next phase | Plug-in point |
|---|---|
| 3 AI providers (done) | `services/ai/` holds the registry, adapters, prompts, runner, and analysis service. |
| 4 Storage and queues | Add adapters next to `services/storage/local.js`. Move the job into BullMQ. Replace polling with server-sent events. |
| 5 Production | Add the Jest and Playwright suites, logging, Docker, and CI. |
