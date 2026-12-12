---
'@ecopages/radiant-ui': patch
---

An invalid `rui-checkbox-group` in a `rui-field` now marks each checkbox `aria-invalid="true"` and leaves the group root without `aria-invalid`. The root has `role="group"`, which does not support `aria-invalid` (WAI-ARIA 1.2), so an invalid group was never announced. The root keeps `aria-labelledby` and `aria-describedby`. Clearing the error removes `aria-invalid` from every checkbox, and a checkbox added later is marked too. The rule is one for every target: a `group` or `list` target that holds native controls hands `aria-invalid` to them and carries none itself. `rui-radio-group`, the select trigger and the other targets keep it on themselves. The tag list (`list`) and the date input root (`group`) hold no native control, so they keep `aria-invalid` as before, which assistive technology ignores; the error still reaches them through `aria-describedby`.

`fieldAria(field, role)` and `fieldAriaBindings(selector, role)` take the role of the target a host paints and omit `aria-invalid` for `group` and `list`, so a host that paints its own ARIA and marks the controls it holds follows the same rule.
