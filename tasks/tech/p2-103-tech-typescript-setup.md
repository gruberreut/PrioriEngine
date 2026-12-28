## 103. One TypeScript setup for every part (`typescript-setup`)

Each part set up its TypeScript checks on its own, so they differ and leave gaps. Checked on 2026-12-28:

- **Not type-checked at all:** the engine's tests and `packages/engine/vitest.config.ts`, and the web app's `.storybook/`. Vitest strips types without checking them, so nothing reports a mistake there. The engine's tests have one today (`packages/engine/test/output.test.ts`, line 6).
- **No linter in the engine and the API.** Only the web app has one. A trial with typescript-eslint's type-aware rules found 1 problem in the engine's source and 51 in the API, of which 43 are unneeded type assertions. It also led to two bugs (§ 10.25, § 10.26).
- **No formatter anywhere.**
- **Different compiler options.** The web app reports unused variables and requires `import type`, and the other two don't. The web app is strict only because TypeScript 6 is by default: its config doesn't say so.
- **Two TypeScript versions:** 5.9 in the engine and the API, 6.0 in the web app. The web app's linter uses 5.9, not the version that compiles the app.
- **Different commands.** The root `typecheck` and `test` cover only the engine, and the web app has no `typecheck`.

The project setup skill (§ 101) must choose the same tools for its TypeScript preset. Make each choice once, and use it in both.

- [ ] Type-check every TypeScript file, including tests, configs and `.storybook/`, and fix the error in the engine's tests. Delete `apps/web/vitest.shims.d.ts`, which refers to a package that isn't installed
- [ ] Put the shared compiler options in one base config that every part extends, with `strict` written out. Decide with the user on `noUncheckedIndexedAccess`, which catches reading a missing array item: it reports 2 errors in the engine, 10 in the API and 28 in the web app
- [ ] Use one TypeScript version in all parts, the linter included. Moving the engine and the API to 6 is a major update, so it follows the policy in § 74 and gets its own PR
- [ ] Lint the engine and the API with the same base rules as the web app, plus the type-aware ones, and fix what they report. Keep the web app's layer rules in its own config
- [ ] Choose a formatter with the user, since it's a new dependency. Format everything in a PR of its own that changes nothing else
- [ ] Give every part the same two commands, one for its fast checks and one for all of them. Add root commands that run them for every part, and make CI and the commit hooks use them. Update the commands in each `AGENTS.md`

**Verified by:** a type error added to a test, a config and a source file of each part, and an unused variable added to each part, all fail that part's fast checks and CI.
