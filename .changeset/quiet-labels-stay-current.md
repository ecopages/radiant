---
'@ecopages/jsx': patch
'@ecopages/radiant-ui': patch
---

Rendering an empty child again no longer clears nodes other code added to that element, so a parent re-render keeps a field's error message, the chips of a select, combobox or tag group, and the select and slider values. `rui-combobox` also updates the selected label in its input when the option is relabelled or arrives after the value was set.

Chip remove buttons can be translated, also in server markup, with a `removeLabel` template such as `Retirer {label}`: on `RuiSelect`, `RuiCombobox`, `RuiEmbeddedTagGroup`, `RuiTag` and `rui-tag-group` (`remove-label`).

`rui-field` seeds its control from the server's `data-default-value` again when no `defaultValue` is set, so server-printed values no longer come up empty.

`rui-field` leaves `requiredText` unset unless you set it, and still says "Required", so an app can apply its own translation to the fields that set none.
