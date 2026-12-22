---
'@ecopages/jsx': patch
'@ecopages/signals': patch
---

Hydration shows the client's content in more cases where the server rendered something else.

- A signal the server rendered is removed when the client has nothing in its place, as in `{condition && signal}`.
- A signal that holds text on the client shows it when the server rendered nothing or an element there.
- A text beside elements at the root of a view shows the client's value.

A computed that stops reading an external store while it subscribes no longer keeps a subscription to that store.
