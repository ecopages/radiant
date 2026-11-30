---
'@ecopages/radiant-ui': patch
---

A portaled surface opened from a `.light` section inside a `.dark` region no longer gets the `dark` class: `PortalController` carries `dark` only when the nearest ancestor marked `dark` or `light` is marked `dark`.
