---
'@ecopages/radiant-ui': patch
---

A key press on a stepper while its button is held with the pointer ends the pointer press, so each sends its own `change`, and the held button stops repeating. `RepeatController` calls `onEnd` for each of the two presses.
