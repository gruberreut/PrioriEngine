## 74. Dependency updates, next runtime check 2027-02 (`dependency-updates`)

**Blocked by:** § 76

Dependencies fall behind until an upgrade is a large, risky jump across several major versions. This section sets a policy that keeps every gap small, and automates what can be automated. Depends on § 69: update PRs are only safe to merge when CI checks them.

The policy:
1. **Runtimes.** Node is the current Active LTS, in `.nvmrc`, the single source for CI and the user's machine; move to the next LTS within two months of its LTS promotion each October. Postgres adopts a new major once it has had its first minor release (about three months after GA), and the same major runs locally, in CI and in production (§ 38).
2. **Automated update PRs come from Dependabot**, for npm and GitHub Actions. It's built into GitHub, free, and needs no third-party app with repo access (the same reasoning as `actions/*` only, `documentation/PROCESS.md` § CI). Rejected: Renovate, which has more options but is a third-party app.
3. **Patch and minor updates** come as one grouped PR a week. When CI is green, the user reviews and merges it.
4. **Each major update gets its own PR**, never grouped and never mixed with feature work. The PR lists the changelog's breaking changes that affect this repo and what was changed for them. A large one gets an LLD-style plan first.
5. **Never more than one major behind**, so each major is handled while it's the only gap.
6. **Cooldown:** Dependabot waits before proposing a freshly published version (e.g. 7 days, 30 for majors), since most malicious npm releases are caught and pulled within days. Security updates skip the cooldown and are handled like bugs.

Who starts what: Dependabot opens the update PRs on its schedule. A green patch/minor group needs only the user's review. A failing group, a major or a security update needs the user to open a session for it. Runtimes have no automatic trigger, so the standing item below is theirs.

- [ ] Write the policy into `documentation/PROCESS.md` and a short rule into `CLAUDE.md`
- [ ] Add `.github/dependabot.yml` (npm and GitHub Actions, weekly, patch and minor grouped, majors separate, cooldowns), and turn on Dependabot security updates
- [ ] Catch up: run `npm outdated`, list the gaps of a major version or more, and upgrade them one PR at a time. (`@types/node` was already aligned with `.nvmrc` at `^26` in PR #25, and should stay on the `.nvmrc` major so typechecks check against the Node that runs the code)
- [x] Make the user's machine follow `.nvmrc`: an `engines` field with `engine-strict=true` in `.npmrc`, so `npm ci` on another Node major fails, plus switching the machine to Node 26 (`nvm use` or Homebrew). Done in PR #25: `engines` is `^26`, and the user's machine runs Node 26 from Homebrew's `node` formula (`node@26` is only an alias of it until Node 27 ships in April 2027; after that a `brew upgrade` moves `node` to 27, `engine-strict` refuses to install, and `brew install node@26` puts the machine back on 26)
- [ ] Upgrade Postgres to 18 on the user's machine (dump and restore the dev database), in the CI service container and in `CLAUDE.md`; take 19 under the policy
- [ ] **Runtime check (standing: never ticked, so this section isn't archived).** Next check due: 2027-02, when Postgres 19.1 is expected (minor releases come quarterly); then 2027-10, when Node 27 becomes LTS. The date is also in this section's title, which the task index shows: when choosing work, compare it with today and raise it with the user once it's reached. After the check, move both to the next date

**Verified by:** Dependabot's first grouped PR passes CI, and `npm outdated` shows no package more than one major behind.
