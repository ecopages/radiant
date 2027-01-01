---
'@ecopages/jsx': patch
'@ecopages/signals': patch
---

Make synchronous updates cheaper:

- A re-render compares a text slot against the text it last wrote instead of reading it back from the DOM, skips the text-content pass for templates without one, and finds a cached template without allocating.
- A computed that reads its dependencies in the same order as its last run records them without a map lookup, and a signal with one watcher notifies it directly.
