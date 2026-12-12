# Knob

`rui-knob` is a form-associated host with view-owned light DOM. The host submits its clamped numeric value when named. Native reset restores the initial `value`, including when the name is assigned after the first connect. `formState()` stores that value separately from the submission value, which is `null` while unnamed.

Pointer drags run through `PointerDragController`. `drag-start`, `input`, `drag-end` and `change` fire from its callbacks in that order, through `emitDragStart`, `emitInput` and `emitDragEnd` in `@/lib/form/value-events`:

- `drag-start`, detail `{ pointerId, value }`: `onStart`, before the press jump commits, so `value` is the value before the drag. A disabled or read-only press is refused by `canStart` and fires neither drag event.
- `input`, detail `{ source: 'pointer' | 'keyboard' }`: a `CustomEvent`, not the `InputEvent` the other form controls dispatch, because an `InputEvent` detail is a number. The restore of a cancelled drag is `pointer`.
- `drag-end`, detail `{ pointerId, reason, before, value }`: `onEnd`, once per drag, before the restoring `input` of a cancel and before the `change` of a release, even when the drag changed nothing. `reason` is the controller's `PointerDragEndReason`; `destroy` (the host disconnected mid-drag) is followed by no `input` or `change`.

The host's own `disabled` prop and ancestor fieldset disability both drive the inner control through `effectiveDisabled`; fieldset disability does not write the host's `disabled` attribute. `RuiForm` validation uses its store. The knob does not set native constraint validity or handle browser state restoration.
