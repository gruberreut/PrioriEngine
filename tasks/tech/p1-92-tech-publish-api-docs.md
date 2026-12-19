## 92. Publish the API docs on GitHub Pages (`publish-api-docs`)

Publish Swagger UI for `apps/api/openapi.yaml` next to the published Storybook, so anyone visiting the repo can browse the API without running it. The README is a portfolio piece, and the API docs belong there with the component library. It needs no deployed API: the page only shows the spec, which is already public in this repo. Split from § 84 so it doesn't wait for the automatic sync check.

- [ ] Check `openapi.yaml` by hand against the routes the server handles (method, path, request and response), and fix any mismatch. Until § 84 is built, nothing checks this automatically
- [ ] Publish on every push to `main` by extending `.github/workflows/storybook-pages.yml`. A Pages site deploys one artifact, so both builds go into it: Storybook at the root as today, Swagger UI under `/api/`. Add `apps/api/openapi.yaml` to the workflow's `paths` filter, and update its name and header comment
- [ ] Use a relative spec URL: the initializer in `apps/api/src/routes/docs.ts` loads `/openapi.yaml` from the domain root, which 404s on a project Pages site (`/PrioriEngine/`)
- [ ] Turn off "Try it out" on the published page, since there's no API for it to call (the spec's only server is `http://localhost:3001`)
- [ ] Link it from the top of `README.md`, next to the Storybook link

Related: § 16's "Gate or remove `/docs` and `/openapi.yaml`" covers only access to the deployed API's endpoints, so it doesn't conflict with this.

**Verified by:** the published page loads the spec and lists every endpoint, the Storybook still loads at its current address, and both README links work.
