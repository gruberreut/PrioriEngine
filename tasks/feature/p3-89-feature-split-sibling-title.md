## 89. Title of the new task created by a split (`split-sibling-title`) — low priority

`POST /api/tasks/:id/split` creates the blank sibling with `title: ""`.

- [ ] Decide whether the API accepts an optional `siblingTitle` in the request body, or the client always prompts for the title after navigation
- [ ] Implement the decision, with tests; update `openapi.yaml` if the request changes
