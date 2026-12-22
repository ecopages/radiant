---
'@ecopages/radiant-ui': patch
---

Fix the navigation menu's values and semantics, and what a tooltip does to its trigger.

- A trigger and panel `value` that contains a quote works. It threw a `SyntaxError` before.
- Triggers no longer carry `aria-haspopup`: their panel holds links, not a menu. `aria-expanded` and `aria-controls` describe it.
- A tooltip keeps the ids its trigger lists in `aria-describedby`, so a tooltip around a field's input no longer silences the field's description and error.
- A tooltip stays while its trigger has keyboard focus, even when the pointer crosses it.
- `RuiNumberFieldViewProps` is exported from `@ecopages/radiant-ui/number-field`.
