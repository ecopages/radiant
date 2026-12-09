---
'@ecopages/radiant-ui': patch
---

Fix a native form reset inside `rui-form` for `rui-switch`, `rui-checkbox` and `rui-checkbox-group`. The browser resets only their inner checkboxes, so a control whose form default is on came back off: the form found its own state unchanged and wrote nothing back. The form now reads and writes the inner checkboxes these controls submit, so they return to the form's defaults.
