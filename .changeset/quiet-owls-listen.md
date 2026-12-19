---
'@ecopages/jsx': minor
---

Upgrade `@ecopages/jsx`, `@ecopages/radiant` and `@ecopages/radiant-ui` together.

`on:*` now adds its listener to the element it is written on, for every event, instead of one delegated listener on the render root. A handler now runs when an ancestor stops the event, and on elements moved elsewhere in the page, such as portaled popups, where `on:click` and `on:input` used to be dropped.

Check in your app:

- Order: an `on:*` handler now runs before the bubble-phase `addEventListener` and `@onEvent` listeners on ancestors, including a component's own; a capture-phase listener on an ancestor still runs first and can stop it. Those bubble listeners see its `preventDefault()`, so calling it can now cancel a component's keyboard or label behaviour.
- `event.stopPropagation()` in an `on:*` handler now keeps the event from those bubble listeners.
- `event.currentTarget` is cleared once dispatch ends. Read it before an `await`.
- `this` in a non-arrow handler is the element, not `undefined`.
- An `on:click` or `on:input` on a component host also hears those events from the host's own parts, unless something stops them below the host.
- A handler per list item is now a listener per item. For long lists, one handler on the container uses less memory.

The `DelegatedEventName` type is removed. `on-native:*` works as before and now behaves the same as `on:*`.
