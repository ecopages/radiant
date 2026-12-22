---
'@ecopages/jsx': patch
---

Render async components on the server, and stream late content out of order.

- `renderToStringAsync(view)` waits for every async component, and rejects on any error unless you pass `onError`. `renderToStream(view)` returns the page as `shell` and late content as `chunks`, and `renderReveal(id, { nonce })` gives the markup that puts a chunk in place.
- `<Loading fallback error>` marks content that may arrive after the page.
- A promise in `renderToString(...)`, an attribute or a text-only element such as `title` now throws an error that names the position. It was written as `[object Promise]` or dropped.
