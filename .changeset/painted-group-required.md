---
'@ecopages/radiant-ui': patch
---

A required `rui-field` around a control host that paints its own ARIA on a `group` or `list` target now says so: the id of a hidden `Required` text is part of `fieldContext.describedBy`, so `fieldAria(field, 'group')` and `fieldAriaBindings(selector, 'group')` put it on the target.
