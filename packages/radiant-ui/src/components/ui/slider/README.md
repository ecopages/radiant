# Slider

`rui-slider` is a form-associated host with view-owned light DOM; the host holds `value` as a `number[]` (`[50]` single, `[25, 75]` range).

Pointer drags run through `PointerDragController`, on the track (`getHandle`) and its thumbs. `drag-start`, `input`, `drag-end` and `change` fire in that order, through `emitDragStart`, `emitInput` and `emitDragEnd` in `@/lib/form/value-events`:

- `drag-start`, detail `{ pointerId, value }`: `onStart`, before a track press moves the nearest thumb, so `value` is the `number[]` before the drag. A thumb press fires it too and moves nothing. A disabled or read-only press is refused by `canStart` and fires neither drag event.
- `input`, detail `{ source: 'pointer' | 'keyboard' }`: a `CustomEvent`, not the `InputEvent` the other form controls dispatch, because an `InputEvent` detail is a number. The restore of a cancelled drag is `pointer`.
- `drag-end`, detail `{ pointerId, reason, before, value }`: `onEnd`, once per drag, before the restoring `input` of a cancel and before the `change` of a release, even when the drag changed nothing. `reason` is the controller's `PointerDragEndReason`; `destroy` (the host disconnected mid-drag) is followed by no `input` or `change`.

`data-dragging` on the track is set from the press (a track press included) to `drag-end`, so the attribute and the events agree. A key pressed during a drag commits its own step with `source: 'keyboard'` and leaves the drag running.
