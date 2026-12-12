---
'@ecopages/radiant-ui': patch
---

Pressing the label of a select now focuses its trigger. The trigger is a `div`, which a browser does not focus from a label, so the press did nothing and ended the field visit when it came from inside the field. A label bound to any focusable control that is not labelable now focuses it, in a `RuiField` or beside a control that wires its own label, including a host's own ARIA target. A label bound to a group of controls (a `fieldset`, or the `group`, `radiogroup` or `list` role) still focuses nothing, even when the group root has a `tabIndex`. A target marked `aria-disabled="true"`, itself or through an ancestor, is not focused, and a press on a link or button inside the label is left to it.
