---
'@ecopages/radiant-ui': patch
---

The live regions of `AnnouncerController` are `<span>` elements instead of `<div>`. A view that hydrates around an element with such regions can then tell them from the element's own `<div>` children, and keeps those.
