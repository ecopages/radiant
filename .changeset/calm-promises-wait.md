---
'@ecopages/jsx': patch
---

Async content renders under a signal that has already aborted, and a render that fails no longer leaves its promises unhandled.

- `renderToStream` and `renderToStringAsync` rejected every view when `signal` had aborted before the render. Content that needs no I/O now renders, at any depth. A `<Loading>` still waiting shows its error view, and pending content outside one still rejects.
- When a render threw, such as `renderToString` for a view that holds a promise, the promises in the view had no rejection handler, so one that failed later ended a Node process. The same happened for a promise in the `fallback` or `error` view of a `<Loading>` that was not shown.
