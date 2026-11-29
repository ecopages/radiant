---
'@ecopages/radiant-ui': minor
---

Fields repaint once per form update, report blur when focus leaves the control, and retain a control's accessible label when the field has no visible label.

- `FormContextActions` now exposes only `register`. Replace `actions.subscribePresentation` with a `formContext` subscription such as `@onContextUpdate({ context: formContext })`.
- Direct `FieldRegistration` and `FormFieldRegistration` readers now return a `NativeValidity` fact from `getValidity`, or `null` for a valid control. Return `{ type: 'customError', message }` in place of `{ valid: false, message }`. `FieldControlAdapter.validity` still accepts its existing shape.
- A checkbox group names all of its checkboxes in server markup and in the browser. Move `name` to the group. Use standalone checkboxes or separate groups when values need separate names.
- The built-in store skips disabled controls during validation and omits their paths from submitted values. Use a read-only control if the value should still submit, or add the value in your submit handler. A supplied store continues receiving control values and native validity. `FormStore.getValues()` and `getState().values` also leave out a disabled control's path; read it with `getValue(name)`. A custom host whose disabled state is neither `:disabled` nor its `disabled` property passes a `disabled(host)` reader to `registerFieldControl`.
- Select, Combobox, standalone Listbox and standalone Tag Group now follow disabled fieldsets and participate in native forms. A named host submits one `FormData` entry per selected value. Read repeated entries with `getAll(name)` and remove duplicate hidden inputs or manual serialization. Use `required` for selection validity. Native reset and browser state restoration restore the selection.
