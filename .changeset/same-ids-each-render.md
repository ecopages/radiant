---
'@ecopages/jsx': minor
'@ecopages/radiant': minor
---

A server render can give its elements the same ids each time.

- `createRenderId()` from `@ecopages/radiant/helpers/create-render-id` gives a host an id for one of its parts: the same one each time in a server render, and a random one in the browser. Bind the part's `id` and every reference to it from one field, so hydration writes them all.
- `createRenderId()` from `@ecopages/jsx/server` is the same for adapters, and returns `undefined` outside a render.
- `withRenderIds()` from `@ecopages/jsx/server`, also for adapters, runs a render of their own with these ids.
- `renderToString`, `renderToStringAsync` and the `renderOptions` of `renderComponent` and `renderController` take `idPrefix`, as `renderToStream` does. Give each render in one document its own, and the same one on each request. Without it, or with an empty one, the ids of a render start with a random token.
- `idPrefix` has to start with a letter and hold only letters, digits, `-` and `_`. A render with another one throws a `TypeError`, also in `renderToStream`, which accepted any string before.
