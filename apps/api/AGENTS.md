# apps/api — AGENTS.md

Guidance for the API server (`apps/api`). Cross-cutting rules (naming, approval policy, task tracking, branch workflow, decision records) live in the root `AGENTS.md`.

Before changing a design here, run `node scripts/decisions/decision-index.mjs --area api` and read the records that apply. The architecture is in `apps/api/ARCHITECTURE.md`.

## Commands

Run from the repository root. There is no lint script.

```bash
npm test -w @priori/api            # vitest run; real-DB tests need PostgreSQL at TEST_DATABASE_URL
                                   # (default postgresql://localhost/priori_test); migrations run automatically
npm run db:migrate -w @priori/api  # apply migrations to DATABASE_URL (default postgresql://localhost/priori_dev)
npm run db:seed -w @priori/api     # seed the dev database
npm run typecheck -w @priori/api   # tsc --noEmit over src/ and test/ (the API is never compiled)
```

## API Server Structure (`apps/api`)

Route handlers live in `apps/api/src/routes/`, one file per entity (e.g. `tasks.ts`, `contexts.ts`, `rank.ts`). Shared HTTP utilities (`json`, `readBody`, `setCorsHeaders`) live in `apps/api/src/lib/http.ts`. Shared request-validation helpers (`parseJsonObject`, `isUuid`, `nonEmptyTrimmed`, `isPositiveNumber`) live in `apps/api/src/lib/validation.ts`: pure functions, no HTTP or DB. A route validates its body with them rather than writing its own `JSON.parse` or UUID check. Which fields a request accepts stays in its route (e.g. `parseCreateBody` in `routes/contexts.ts`).

Each route file exports a single factory function — `create<Entity>Handler(db, ...deps)` — that returns a `(req, res, pathname, method) => Promise<boolean>` handler. The handler returns `true` if it matched and responded, `false` to pass through. `server.ts` is responsible only for startup (DB init, env vars) and iterating the handler list; it never contains route logic itself.

**Create endpoints the web client data store calls** (`POST /api/contexts`, `POST /api/tasks`) follow the create contract in [`apps/web/guidelines/STORE_BEST_PRACTICES.md`](../web/guidelines/STORE_BEST_PRACTICES.md) § 8: a client-generated id, never overwriting a row, 200 for an idempotent retry, and 409 with a machine-readable `code`. `POST /api/tasks` doesn't meet it yet (§ 97), so the store doesn't retry task creates.

## Database Access Pattern

When a DB table needs to be read or written from more than one file, extract the query into a shared function in `apps/api/src/db/queries.ts`. Route handlers and other modules import from there rather than inlining the same Drizzle query in multiple places.

Example: `queryTasks(db, userId)` is defined once in `queries.ts` and used by both `routes/tasks.ts` and `routes/rank.ts`.

## Type Checking

`npm run typecheck -w @priori/api` (`tsc --noEmit` over `src/` and `test/`) must pass: `tsx` and Vitest strip types without checking them. A dependency that ships no types gets a minimal `declare module` in `src/types/`, typed for what the code uses (not `any`). Why: `documentation/ARCHITECTURE.md` § API Layer › Type checking.

## API Testing Strategy

Test files live in `apps/api/test/`, mirroring the `src/` structure.

**High-value areas use real DB integration tests** (connects to `priori_test`, runs migrations, seeds data per test). Use this approach when the logic is tightly coupled to DB queries, involves non-trivial mutations, or where a silent regression would be costly. Current high-value areas: `routes/tasks.ts` (including the split operation), `routes/rank.ts` (the DB→engine pipeline), and `routes/contexts.ts` (the create contract's id and name conflicts, and `GET /api/contexts`'s creation order).

**Lower-value areas use a mocked DB** to keep setup overhead low. Use this when the logic is simple CRUD with no complex invariants. No current example.

Shared DB test helpers (seed functions, `clearAll`, migration runner) live in `apps/api/test/helpers/db.ts` and are used only by the real-DB test files.

When adding a new route or query, apply the same judgment: if the logic has meaningful invariants or the failure mode is hard to detect, use a real DB test.

## API Documentation

Every HTTP endpoint must be documented in `apps/api/openapi.yaml` before implementation is considered complete. The entry must include: method + path, a description, the full request/response schemas (field name, type, required/optional, default), and a request/response example.

Current standard: **OpenAPI** (`apps/api/openapi.yaml`), served interactively as Swagger UI at `GET /docs` (raw spec at `GET /openapi.yaml`). `apps/api/API.md` only points here; don't document endpoints in it.

Keep the spec in sync — update it in the same commit as any endpoint change.
