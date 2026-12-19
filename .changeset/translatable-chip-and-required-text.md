---
'@ecopages/radiant-ui': patch
---

Two English strings can now be set, with the same text as the default:

- `selectedOptionsLabel` on `RuiSelect` and `RuiCombobox` names the chip list of a multiple selection with `options` (`'Selected options'`).
- `requiredText` on `rui-field` (attribute `required-text`) is the hidden text that says a required `group` or `list` is required (`'Required'`).

A painted chip list also follows a later change of its wrapper's `label`.
