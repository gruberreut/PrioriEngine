## 77. End-to-end tests with Playwright (`e2e-playwright`)

Found by an external review of the § 56 / § 69 work: the web tests stub `fetch` and the API tests call handlers directly, so nothing checks that the web app and the API work together. § 76 checks that by hand once; this section makes it a check on every PR.

It also gives the agent a repeatable way to try a change in the running app the way a user would (user, reviewing § 78). Until then, `guidelines/FINISHING_A_BRANCH.md` § Running app does it by hand in a browser, with instructions for the port, the database and the window width. Playwright turns those into configuration.

**Open issues, to settle with the user before the setup:**

- [ ] **Order with § 76.** Suggested: do this section first and automate the § 76 checks that suit it, leaving only the rest for hand checks. The cost: § 48, § 67, § 74 and § 87 wait for § 76, so they'd wait longer. If agreed, add the "Blocked by" line to § 76
- [ ] **Which scenarios stay in the repo.** Suggested: keep one when it covers a main journey or a bug that unit tests can't catch; a scenario written only to look at one change isn't committed. Keeping them all makes the suite slow and costly to maintain
- [ ] **Where screenshots go.** Suggested: a dedicated folder ignored by git (e.g. `apps/web/e2e/screenshots/`), which CI uploads with the run (`actions/upload-artifact`), so the PR can link to them. Uploads expire after the retention period, and the agent's local screenshots aren't on the PR unless CI takes the same ones. Alternative: commit them, which keeps them for good but grows the repo with every PR, and they go out of date
- [ ] **Screenshots as evidence, or compared automatically.** Suggested: only evidence that the agent and the user look at. Comparing them with saved images (`toHaveScreenshot`) catches unintended changes, but fonts render differently on macOS and in CI, and each intended design change needs new images. Consider it once the design settles
- [ ] **Browsers.** Suggested: Chromium only at first. WebKit is closer to Safari on iPhones, but makes each run longer
- [ ] **Development or production build of the web app.** The dev server is simpler and already proxies `/api`. The built app is closer to what users get, but `vite preview` needs its own proxy setting

**Setup:**

- [ ] Set up Playwright in `apps/web`, running against the real API. It starts both servers itself, and never reuses one that's already running, which could be another checkout's
- [ ] Make the ports configurable: 3001 is fixed in `apps/api/src/server.ts` and in the proxy in `apps/web/vite.config.ts`, so today a test run can't start next to `npm run dev`
- [ ] Use its own database, migrated and seeded before the run: not `priori_dev`, and not `priori_test`, which the API tests clear. Between tests, clear tasks and contexts but keep the user: the API looks up the dev user once, at startup
- [ ] Two screen sizes, 360px and 1280px wide, for each journey
- [ ] First journeys: create a context and a task inside it, and see the task; the failure dialog when a create's request fails (abort it with `page.route(...).abort()`; going offline with `setOffline` only pauses the create, see § 76)
- [ ] Run it as its own job in the PR checks workflow (`.github/workflows/pr-checks.yml`), with a Postgres service like the `api` job's, and add the job to the "main: PR checks required" ruleset (the user's step on GitHub)
- [ ] Write a decision record (`AGENTS.md` § Decision Records), with the alternatives considered. Playwright over Puppeteer: it includes a test runner, automatic waiting, screen-size settings and starting the servers, which Puppeteer leaves to us
- [ ] Add the command to `AGENTS.md` § Commands (or `apps/web/AGENTS.md` § Commands, if it runs against the web app only)

**Use it to check each change:**

- [ ] Replace the by-hand instructions in `guidelines/FINISHING_A_BRANCH.md` § Running app: the agent writes or extends a scenario for each changed flow, runs it at both sizes, and looks at the screenshots itself, since a script only catches what it was told to check. Keep the by-hand check for what a scenario can't cover
- [ ] The "Tried in the running app" line names the scenarios that ran and links to the screenshots. Update `.github/pull_request_template.md`, the audit in `/finish-pr` § 2, and write a decision record that replaces the entry in `documentation/PROCESS.md` § Branch and PR workflow, which says why screenshots aren't on the PR today

**Verified by:** the job is green on its PR, a throwaway change that breaks one journey turns it red, and the next web PR's "Tried in the running app" line names its scenarios and links to the screenshots.
