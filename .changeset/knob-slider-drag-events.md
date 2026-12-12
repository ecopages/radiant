---
'@ecopages/radiant-ui': minor
---

`rui-knob` and `rui-slider` fire `drag-start` and `drag-end`, bubbling composed `CustomEvent`s with the pointer id and the value before the drag, and the `reason` a drag ended with. `drag-end` fires once per drag, before the restoring `input` of a cancel and before the `change` of a release. Their `input` is now a `CustomEvent` with `detail.source` of `pointer` or `keyboard` instead of an `InputEvent`. A slider track press now sets `data-dragging` from the press, and a key pressed during a slider drag no longer ends it. Exports `RuiKnobDragStartDetail`, `RuiKnobDragEndDetail`, `RuiSliderDragStartDetail`, `RuiSliderDragEndDetail`, `RuiInputDetail` and `RuiInputSource`.
