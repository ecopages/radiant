---
'@ecopages/radiant-ui': patch
---

Options and tags keep an id of their own when the list changes. In a `RuiCombobox` or `RuiSelect` whose options were replaced, two options could share an id, and a screen reader could announce the wrong one.
