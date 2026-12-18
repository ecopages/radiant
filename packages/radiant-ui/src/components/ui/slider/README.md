# Slider

`rui-slider` is a form-associated host with view-owned light DOM; the host holds `value` as a `number[]` (`[50]` single, `[25, 75]` range).

Pointer drags run through `PointerDragController`, on the track (`getHandle`) and its thumbs. `rui-drag-start`, `input` for each move that changes the value, `rui-drag-end` and, when the value changed, `change` fire in that order, through `emitDragStart` and `emitDragEnd` in `@/lib/drag-events` (`RuiDragStartDetail<number[]>`, `RuiDragEndDetail<number[]>`) and `emitInput` in `@/lib/form/value-events`:

- `rui-drag-start`, detail `{ pointerId, value }`: `onStart`, before a track press moves the nearest thumb, so `value` is the `number[]` before the drag. A thumb press fires it too and moves nothing. A disabled or read-only press is refused by `canStart` and fires neither drag event.
- `rui-drag-end`, detail `{ pointerId, reason, before, value }`: `onEnd`, once per drag, before the restoring `input` of a cancel and before the `change` of a release, even when the drag changed nothing. `reason` is the controller's `PointerDragEndReason`; `destroy` (the host disconnected mid-drag) is followed by no `input` or `change`.

`data-dragging` on the track is set from the press (a track press included) to `rui-drag-end`, so the attribute and the events agree. A key pressed during a drag commits its own step and leaves the drag running, and the pointer keeps driving the thumb it pressed, even when the key moved the other thumb of a range. The track sets `touch-action: none`, so a touch press on it drags instead of scrolling the page.
