---
'@ecopages/radiant-ui': minor
---

The name and the disabled state live on the control, and `RuiField` only reads them. Breaking: remove the `name` and `disabled` props from `RuiField`; write `name` (and `disabled`) on the control, inside a field or outside one, or wrap a group of controls in a native `<fieldset disabled>`. The field reads the control's name through the new `readControlName` helper, registers the control with `RuiForm` under it, and uses it as the key for errors, rules and the label and description wiring. It reads the name again on `rui-control-connect`, on a form change, on an event from the control and on focus leaving it, and renames the registration when it changed. A control without a name is not registered, and inside `rui-form` the field warns about it once in development. The field no longer writes names, `disabled` or `aria-disabled` onto controls, in server markup or in the browser, so an unnamed field no longer clears a name; style a disabled field with `rui-field:has(:disabled)`.

`RuiSelect`, `RuiCombobox`, `RuiListbox` and `RuiTagGroup` take a `name`, which is their key in `RuiForm`. `RuiCheckboxGroup` with `options` writes its `name` on every checkbox it renders, and composed checkboxes carry their own. `registerFieldControl` loses its `submission` option, because the field no longer names anything; a registered host carries its own `name`.
