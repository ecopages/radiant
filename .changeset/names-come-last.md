---
'@ecopages/radiant-ui': patch
---

`RuiField` no longer warns that a control has no name while a render is still assigning it, as when fields are reordered, and `RuiForm` keeps the registration of a control that is replaced in the same render that removes another field.
