---
'@ecopages/signals': patch
'@ecopages/radiant': patch
---

Improve reactive update performance for computed signals, member observation, projected bindings, and legacy `@state` fields.

- A projected binding (`this.$.field.map(...)`) now follows a value mutated in place when its member notifies for the same reference.
- In production, a host with no `@onUpdated` method and no `updated()` override no longer schedules an update cycle for its own field writes, so `updateComplete` can resolve sooner, and a write made before a first `@onUpdated` callback is registered at runtime is not delivered to it.
