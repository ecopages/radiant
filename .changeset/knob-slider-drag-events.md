---
'@ecopages/radiant-ui': minor
---

`rui-knob`, `rui-slider`, `rui-window-splitter` and the `rui-sidebar` resize handle fire `rui-drag-start` and `rui-drag-end` around a pointer drag. Both are bubbling, composed `CustomEvent`s. `rui-drag-start` carries `{ pointerId, value }` with the value before the drag, fired before the press moves anything. `rui-drag-end` carries `{ pointerId, reason, before, value }`, fires once per drag with `reason` of `release`, `cancel` or `destroy`, and on the knob and slider comes before the restoring `input` of a cancel and before the `change` of a release. A sidebar press fires nothing unless `collapsible` is `off`, and the splitter and sidebar add no cancel restore. The detail types are `RuiDragStartDetail<V>` and `RuiDragEndDetail<V>`; the sidebar and splitter value is a `number` (the sidebar in pixels), the slider's a `number[]`.

`input` and `change` are unchanged. A slider track press now sets `data-dragging` from the press, and a key pressed during a slider drag no longer ends it. The slider track, the splitter separator and the sidebar resize handle set `touch-action: none`, so a touch drag on them is not taken by page scrolling.
