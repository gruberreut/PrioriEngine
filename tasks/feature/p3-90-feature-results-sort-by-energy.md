## 90. Take energy into account when ordering the results shown (`results-sort-by-energy`) — low priority

The ranking page lists the tasks it shows shortest first (client-side, `ResultsPanel`), but ignores their energy level. The original idea was to show the easiest and quickest tasks first. The engine's choice of which tasks to show is separate (`documentation/ARCHITECTURE.md` § Stage 3 — Ranker).

- [ ] Decide whether energy affects the order, and how it combines with duration (e.g. shortest first, then lowest energy)
- [ ] Implement the decision, with tests
