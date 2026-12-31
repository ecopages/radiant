---
'@ecopages/jsx': patch
---

Fix runtime and hydration defects found by the strict package audit:

- Transported text-content templates keep static text around child slots, and text-content slots are classified by one shared template scanner instead of an end-anchored opening-tag check.
- `MapItems` accepts `stateKey` so multiple views reading one list signal keep separate rows, projectors and subscriptions; the default key still serves a single view across re-renders.
- Hydration cleans markers once per element, maps blueprint paths past slot comments to the actual server nodes, aligns or falls back when static siblings and slot content differ, and preserves matching server nodes.
- A component can return a thenable without `.catch`, and its `then` is called only when its value is awaited. Cross-realm promises are handled like native ones.
- A synchronous source write during a mounted range update is queued and applied after the current apply instead of being overwritten. A range that writes a new value to its own source 100 times in a row throws instead of looping.
- The client template shape cache is bounded like the SSR shape caches.
