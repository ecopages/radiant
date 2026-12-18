---
'@ecopages/radiant-ui': patch
---

Bundle the `RuiField` value adapter of a control with that control. An app no longer ships the adapters of the controls it does not import.

A field now needs a control's entry imported in the browser to read and write it. It does not write server-rendered markup of a control whose entry is never imported there, such as a `rui-switch`, and the form submits that markup's `value` attribute (empty without one) instead of the control's state.
