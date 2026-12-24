---
'@ecopages/radiant-ui': minor
---

Add `HoverIntentController`, which opens and closes a surface as the pointer or focus moves over its trigger. The tooltip, hover card and navigation menu use it.

- `RuiTooltip` takes `closeDelay`, in milliseconds. Default: `80`.
- A hover card stays open while its trigger or its content has keyboard focus and the pointer leaves, and closes when focus leaves its content.
- A navigation menu panel opened on hover stays open while something in it has keyboard focus.
