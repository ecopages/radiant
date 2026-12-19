---
'@ecopages/radiant': minor
---

Upgrade `@ecopages/jsx`, `@ecopages/radiant` and `@ecopages/radiant-ui` together.

`@onEvent` with `selector` or `ref`, and `subscribeEvent`, now decide which part an event happened on in the capture phase, before any listener below the host runs. A view's `on:click` that removes or moves the element no longer makes the host's handler skip.

The handler still runs in the phase it did before. A listener below the host that changes what a selector matches, for example by adding a class or a `data-ref`, no longer changes which host handlers run for that event.
