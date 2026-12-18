---
'@ecopages/radiant-ui': patch
---

A key press on a stepper while its button is held with the pointer ends the pointer press, so each sends its own `change`, and the held button stops repeating. `RepeatController` calls `onEnd` for each of the two presses. On a number field, starting a press on one stepper also ends a press on the other, by key or pointer, so each reports its own value. `RepeatController` gains `end()`, which ends the press in progress.
