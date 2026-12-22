---
'@ecopages/jsx': patch
'@ecopages/signals': patch
---

Hydration shows the client's content where the server rendered something else.

- When an element's server nodes do not match its children, as in `{condition && signal}` with another condition, its children are rendered again. The rest of the page keeps its server nodes. Such content used to be lost, repeated or left behind.
- An element that is another element on the client is replaced, and its siblings stay.
- A signal that holds text on the client shows it when the server rendered nothing or an element there.
- An element that has no children on the client keeps the content it has in the page, since a script may have put it there.

A computed that stops reading an external store while it subscribes no longer keeps a subscription to that store.
