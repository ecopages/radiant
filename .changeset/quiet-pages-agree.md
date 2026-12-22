---
'@ecopages/jsx': patch
'@ecopages/signals': patch
---

Hydration shows the client's content where the server rendered something else, as in `{condition && signal}` with another condition. Such content used to be lost, repeated or left behind.

- Server nodes that match none of an element's children are removed, and a child without nodes is rendered. Every other node stays, so an input keeps its focus and text when a sibling comes or goes.
- An element that is another element on the client is replaced, and its siblings stay.
- A signal that holds text on the client shows it when the server rendered nothing or an element there.
- Raw markup (`unsafeHtml`) and DOM nodes are rendered when the server had something else in their place.
- An element that has no children on the client keeps the content it has in the page, since a script may have put it there.

A computed that stops reading an external store while it subscribes no longer keeps a subscription to that store.
