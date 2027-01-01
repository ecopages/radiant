---
'@ecopages/radiant': minor
---

`this.$` bindings now deliver in the host's update cycle: a change writes the DOM in the microtask after it, with the latest value, before `@onUpdated` callbacks, the render and `updated()`, instead of on every write. A burst of writes costs one DOM write, so many synchronous updates in a row are about 8x faster.

Code that reads the DOM right after a write must wait for it: `await host.updateComplete`. Subscribers of a binding (`this.$.count.subscribe(...)`) are notified in the cycle too. `get()` stays current, and `@bindTo` and `registerUpdateCallback` stay synchronous.
