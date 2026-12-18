---
'@ecopages/radiant-ui': patch
---

Accept a `description` on the options of `RuiRadioGroup`, `RuiCheckboxGroup` and `RuiListbox`, and so of `RuiSelect` and `RuiCombobox`. It renders under the label and describes the radio, checkbox or option without joining its name. The select trigger, chips and combobox input show the label only, and typing matches the label.

A `RuiField` around a hand-written `rui-radio-group` now puts its label, description and error links and its invalid and required state on the `[data-radio-group-root]`, as it does for `RuiRadioGroup`, not on a radio. As there, a press on the field label now focuses nothing.
