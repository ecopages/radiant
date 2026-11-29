---
'@ecopages/radiant-ui': patch
---

Measure a swipe's speed at release, so a flick after a pause counts, repeat number-field steps while a stepper is held, and add momentum helpers, press-and-hold controllers and input hints.

- `SwipeController` with `minVelocity` reads the pointer's speed over the moves just before the release instead of the average since the press. A press held still for 400 ms and then flicked 30 px in 30 ms now swipes.
- New `createVelocityTracker({ horizon, staleAfter, maxSpeed })`, `projectDistance(velocity, decay)` and `rubberBand(distance, dimension, constant)` in `@ecopages/radiant-ui/helpers`: the speed of one coordinate over its last samples, the distance a release at that speed coasts, and the damped overscroll past an edge.
- `RuiNumberField` steppers step on press and keep stepping every 50 ms once held for 500 ms, as a native spin button does, and stop at a bound. A touch steps when it lifts, or once held, so a scroll that starts on a stepper does not step. Each step dispatches `input` and `change` on the input.
- New `HoldController` and `RepeatController` in `@ecopages/radiant-ui/controllers`. `HoldController` reports a press held for `delay`; moving past `tolerance` first, a scroll, Escape or window blur cancels it, a held or canceled press sends no pointer click, and the handle gets `data-holding`, `data-held` and `--hold-delay`. `RepeatController` steps on press and repeats while held, pauses while the pointer is outside the button, stops when a step returns `false`, and steps on Enter, Space and a click that comes from no pointer press.
- New `inputHints(kind, { enter })` in `@ecopages/radiant-ui/helpers` returns the `inputmode`, `enterkeyhint`, `autocomplete`, `autocapitalize`, `autocorrect` and `spellcheck` that agree for `email`, `url`, `tel`, `one-time-code`, `numeric`, `decimal`, `search`, `name`, `username`, `postal-code`, `current-password` and `new-password`. It never sets `type` or validation. `RuiInput` takes its `numeric` keyboard for a digits-only mask from it, with the same output.

Breaking: `resolveSwipeDirection` takes `velocity` (`{ x, y }` in px per ms, the new `SwipeVelocity` type) instead of `elapsedMs`, and a flick needs that velocity to point the way of the travel. `SwipeController.resolveDirection(dx, dy, velocity)` receives the release velocity instead of the elapsed ms. `RuiNumberField` no longer has public `increment()` and `decrement()` methods: they were the steppers' click handlers.
