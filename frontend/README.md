# Creatify frontend

Next.js 16 (App Router), TypeScript, Tailwind CSS 3, Framer Motion, TanStack Query, React Hook Form, Zod.

```bash
cp .env.example .env.local     # NEXT_PUBLIC_API_URL, default http://localhost:5000/api/v1
npm install
npm run dev                    # http://localhost:3000
```

The backend must be running (see the repository README).

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | TypeScript check |

## Where things are

- `src/lib/api.ts`: the one place that talks to the API. Adds the token, refreshes it once on expiry, turns failures into `ApiError`.
- `src/lib/auth-context.tsx`: session state, sign in and out, restore from the refresh cookie.
- `src/services/`: one function per API call.
- `src/hooks/queries.ts`: data hooks and mutations with cache refresh.
- `src/components/layout/auth-gates.tsx`: `RequireAuth` and `GuestOnly`.
- `src/services/ai.ts` and `src/features/image-studio/analysis-panel.tsx`: product analysis and prompt ideas.
- `src/components/shared/live-progress.tsx`, `real-video.tsx`: live generation status and real video playback.
- `public/images/demo/`: decorative artwork only. It is not used as data.
