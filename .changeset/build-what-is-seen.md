---
'@ecopages/radiant-ui': patch
---

Three controllers for work that depends on what is in view, in `@ecopages/radiant-ui/controllers`.

- `createIntersectionController` tells whether any of some elements is in view.
- `createFrameLoopController` runs a callback on one `requestAnimationFrame` loop for the page, which rests when nothing changes.
- `createDeferredContentController` (experimental) has content built shortly before it comes into view and removed when it is far, keeping its height.
