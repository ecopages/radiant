# Window splitter

`rui-window-splitter` moves its separator by key and by pointer drag through `PointerDragController`. A pointer drag fires `rui-drag-start`, `rui-splitter-change` for each move that changes the value, then `rui-drag-end`, through `emitDragStart` and `emitDragEnd` in `@/lib/drag-events`:

- `rui-drag-start`, detail `{ pointerId, value }`: `onStart`, before the first move applies, so `value` is the splitter value before the drag.
- `rui-drag-end`, detail `{ pointerId, reason, before, value }`: `onEnd`, once per drag. `reason` is the controller's `PointerDragEndReason`; `destroy` means the host disconnected mid-drag. A `cancel` keeps the dragged value: the events add no restore.

A key press moves the separator and fires `rui-splitter-change` only.
