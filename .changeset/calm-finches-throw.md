---
'@ecopages/signals': patch
---

- `State.set()` and `fromExternalStore` rethrow a watcher error that is falsy, such as `0` or `undefined`, instead of swallowing it.
- A computed signal allocates less on each recompute.
