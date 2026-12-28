## 38. Deployment & production readiness (`alpha-deployment`)

Nothing in the repo currently deploys anywhere — confirmed by inspection: no Dockerfile, no CI/CD config, no hosting config, and no `.env` file at any level. Per `AGENTS.md`'s "smallest footprint" guidance, this needs explicit decisions before implementation, not a default choice.

**Findings from the current codebase:**
- `apps/api/src/db/index.ts` falls back to `postgresql://localhost/priori_dev` when `DATABASE_URL` isn't set — no other env-driven config exists anywhere in the repo
- `apps/api/src/server.ts` hardcodes `PORT = 3001` and only has a `dev` script (`tsx watch`) — no compiled production start script
- `apps/web`'s services call relative paths (`/api/tasks`, etc.), which only resolve today via `vite.config.ts`'s dev-only proxy to `localhost:3001` — nothing serves API and web from the same origin in production, and nothing proxies between them
- `apps/api/src/lib/http.ts` hardcodes `Access-Control-Allow-Origin` to `http://localhost:5173` (tracked in §16, trigger now met — see §37)

**Decisions needed first:**
- [ ] Choose a hosting approach for `apps/api` (e.g. a small VM/PaaS like Render/Fly/Railway, or a serverless adapter) and for `apps/web` (static hosting — Vercel/Netlify/Cloudflare Pages — or served by the same host as the API)
- [ ] Choose a production Postgres (managed instance vs. self-hosted) — separate from the local dev DB `priori_dev`
- [ ] Decide how the web app reaches the API in production: same-origin reverse proxy (keeps the existing relative-path `fetch` calls unchanged) vs. an absolute API base URL baked in at build time (requiring every `fetch()` call site to be updated)

**Implementation, once the above is decided:**
- [ ] Add environment-driven config for whatever the chosen host needs (DB connection string, port, CORS origin) — currently only `DATABASE_URL` is env-driven
- [ ] Add a production build/start path for `apps/api` (compiled output + a `start` script, not `tsx watch`)
- [ ] Run `drizzle-kit migrate` against the production DB as part of the deploy step
- [ ] Wire the real CORS origin and gate `/docs`/`/openapi.yaml` per §16's now-triggered items
- [ ] Basic smoke test against the deployed instance before sending out invites (sign up, rank a task, complete a task, at minimum)
- [ ] Write a decision record (`AGENTS.md` § Decision Records) for the hosting choice and the API-reachability decision
- [ ] Link the live app at the top of `README.md`, ahead of the Storybook link on the same line (`**▶ [Try the app](…)** · **▶ [Component library (Storybook)](…)**`), and make it the repo's website in the GitHub About box (`gh repo edit --homepage <url>`), replacing the Storybook URL there. The README is a portfolio piece, so both links stay at the top
