---
'@ecopages/jsx': patch
---

Fix runtime and hydration defects found by the strict package audit:

- Transported text-content templates keep static text around child slots, and text-content slots are classified by one shared template scanner instead of an end-anchored opening-tag check.
- `MapItems` accepts `stateKey` so multiple views reading one list signal keep separate rows, projectors and subscriptions; the default key still serves a single view across re-renders.
- Hydration cleans markers once per element, maps blueprint paths past slot comments to the actual server nodes, aligns or falls back when static siblings and slot content differ, and preserves matching server nodes.
- Thenable components and cross-realm promises use one promise-aware rejection path instead of calling `.catch` only on native promises.
- A synchronous source write during a mounted range update is queued and applied after the current apply instead of being overwritten.
- The client template shape cache is bounded like the SSR shape caches.
