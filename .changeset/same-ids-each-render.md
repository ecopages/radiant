---
'@ecopages/jsx': minor
'@ecopages/radiant': minor
---

A server render can give its elements the same ids each time.

- `createRenderId()` from `@ecopages/jsx/server` returns an id that is unique in the active render. `@ecopages/radiant/helpers/create-render-id` exports the same function for hosts: it returns `undefined` in the browser.
- `renderToString`, `renderToStringAsync` and the `renderOptions` of `renderComponent` and `renderController` take `idPrefix`, as `renderToStream` does. Give each render in one document its own, and the same one on each request. Without it, the ids of a render start with a random token.
- `withRenderIds(idPrefix, render)` includes work done before a render in its ids.
