---
'@ecopages/radiant-ui': patch
---

`rui-field` keeps the `id` you write on its description and error elements, and describes the control with it.

For a control host that paints its own ARIA, `fieldAria` and `fieldAriaBindings` keep the `aria-describedby` already on the target: the field lists those ids ahead of its own on `fieldContext.describedBy`, and lists none until the target has rendered. `fieldAriaBindings` no longer removes the target's authored attributes before the field publishes.
