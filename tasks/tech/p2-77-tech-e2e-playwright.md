## 77. End-to-end tests with Playwright (`e2e-playwright`)

Found by an external review of the § 56 / § 69 work: the web tests stub `fetch` and the API tests call handlers directly, so nothing checks that the web app and the API work together. § 76 checks that by hand once; this section makes it a check on every PR.

- [ ] Set up Playwright in `apps/web`, running against the real API and a test database (like the API tests' `TEST_DATABASE_URL`)
- [ ] First journeys: create a context and a task inside it, and see the task; the failure dialog when a create's request fails (abort it with `page.route(...).abort()`; going offline with `setOffline` only pauses the create, see § 76)
- [ ] Run it as its own job in the PR checks workflow (`.github/workflows/pr-checks.yml`), and add the job to the "main: PR checks required" ruleset
- [ ] Record the decision in `documentation/ARCHITECTURE.md`, with the alternatives considered
- [ ] Add the command to `AGENTS.md` § Commands (or `apps/web/AGENTS.md` § Commands, if it runs against the web app only)

**Verified by:** the job is green on its PR, and a throwaway change that breaks one journey turns it red.
