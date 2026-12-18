---
'@ecopages/radiant-ui': patch
---

Bundle the `RuiField` value adapter of a control with that control. An app no longer ships the adapters of the controls it does not import.

For server-rendered markup of a control whose entry is never imported in the browser, the field still reads and writes a `rui-checkbox`, `rui-checkbox-group`, `rui-switch`, `rui-radio-group` or `rui-number-field` through its native inputs, and now keeps what the visitor chose in them before the scripts loaded. A `rui-select`, `rui-combobox`, `rui-listbox`, `rui-tag-group`, `rui-slider`, `rui-knob` or date control now needs its entry: without it the form submits the markup's `value` attribute as a string (empty without one), no longer as a list or a number, and the field writes nothing into it. A disabled date field or date range picker is then not seen as disabled, so its value is still submitted.
