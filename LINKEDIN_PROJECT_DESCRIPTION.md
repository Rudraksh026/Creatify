## Creatify — AI Ad Creative Platform
**Full-Stack Developer** | Dec 2024–Present | [Live Demo](https://creatify-delta.vercel.app/)

**One-liner:** Upload product photo → AI analyzes it → generates on-brand ad images & videos. Zero-cost demo mode.

---

### Problem
Generic AI hallucinates logos, distorts packaging, ignores brand colors. Marketers choose: slow designers or off-brand AI.

### Solution
Grounded pipeline: **Vision analysis → editable prompts → multi-output image/video studios with live progress, usage controls, restart-resilient video.**

---

### Stack
**Frontend:** Next.js 16, TS, Tailwind, TanStack Query, Framer Motion, RHF + Zod  
**Backend:** Express 5, MongoDB, JWT (15min + rotated httpOnly refresh), bcryptjs  
**AI:** OpenRouter (vision, image, video) via provider adapter; mock provider for zero-key dev  
**Infra:** Docker, signed HMAC URLs, sharp thumbs, byte-range video

---

### Features (Phase 3)
- **Auth:** Register/login/reset, CSRF header, reuse-detection revocation, 404-not-403 privacy
- **Projects/Assets:** CRUD, search/filter/paginate, magic-byte validation, signed expiring URLs
- **AI Pipeline:** Analysis (editable) → Prompt ideas (3 with rationale) → Image Studio (1-4, retry, idempotent) → Video Studio (task-ID survives restarts)
- **Controls:** Daily limits, cost tracking, dashboard, notifications, global search
- **Architecture:** Layered, provider abstraction (swap mock↔openrouter per feature), storage abstraction (S3/R2 ready), queue-ready runner

---

### Security
Zod + `$`/`.` guard | Magic-byte validation | Signed HMAC delivery | Tiered rate limits | No stack traces | X-Request-Id | Idempotency keys

---

### Next (Phases 4–5)
BullMQ + SSE | S3/R2 adapters | Admin panel | Email verification | Jest + Playwright + CI/CD

---

**Try it:** https://creatify-delta.vercel.app/ (demo@creatify.app / Demo@12345)