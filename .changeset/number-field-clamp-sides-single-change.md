---
'@ecopages/radiant-ui': patch
---

`rui-number-field` now matches the Base UI number field in three ways. A typed number outside `min-value`..`max-value` is clamped to the nearest bound when it is committed (Enter or blur), before `change` reaches a listener on the field or a bubble listener above it; a number off the step grid is still kept as typed, and empty or non-numeric input is unchanged. A new `stepper-layout="sides"` attribute (`stepperLayout` on `RuiNumberField`) puts the decrement before the input and the increment after it; the default `end` keeps the current layout. A stepper press now dispatches `input` on each step but `change` once when the press ends, where it used to dispatch `change` on every step of a held press, so a listener that counted per-step `change` events should read `input` instead. `RepeatController` gains an optional `onEnd` callback that runs when a press, key press or click ends; a key press also ends when the button loses focus.
