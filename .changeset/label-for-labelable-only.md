---
'@ecopages/radiant-ui': patch
---

The label of a `RuiField` now has a `for` only when its control is labelable (a native input, button, select, textarea, or a form-associated host). Before, `for` named the ARIA target even when that was a `div`, so the label of a checkbox group, a radio group, a tag group, a date input, a select or a listbox pointed at an element no label can label (`label.control` was `null`, which validators flag). Those controls are still named by `aria-labelledby`, and pressing the label still focuses what it focused before. A `for` the field wrote earlier is taken back when the control stops being labelable, and one the author set stays. A host that paints its own ARIA gets a `for` only when its target is in the document at the field's sync, so a target rendered afterwards has none and is named by `aria-labelledby`. `focusTargetOnLabelPress` takes an optional `getTarget` for a label with no `for`.
