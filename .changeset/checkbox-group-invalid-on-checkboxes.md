---
'@ecopages/radiant-ui': patch
---

An invalid `rui-checkbox-group` in a `rui-field` now marks each checkbox `aria-invalid="true"` and leaves the group root without `aria-invalid`. The root has `role="group"`, which does not support `aria-invalid` (WAI-ARIA 1.2), so an invalid group was never announced. The root keeps `aria-labelledby` and `aria-describedby`. Clearing the error removes `aria-invalid` from every checkbox, and a checkbox added later is marked too.

An invalid `rui-date-input`, `rui-date-field` or `rui-date-range-picker` now renders `aria-invalid="true"` on each segment (`spinbutton`, or `textbox` on iOS) and its `role="group"` root no longer carries `aria-invalid`, so an invalid date is announced. The date input reads the field's state from `fieldContext`, so a segment it renders again keeps the attribute. The bordered surface of each date control now shows the `error` border while a segment is invalid, as the Date Field docs already said.

The rule is one for every target: a `group` or `list` target never carries `aria-invalid`. The tag list (`list`) has none either, as its tags (`listitem`) do not support it; the error reaches it through `aria-describedby`. `rui-radio-group` (`radiogroup`), the select trigger and the other targets keep it on themselves.

`fieldAria(field, role)` and `fieldAriaBindings(selector, role)` take an optional role of the target a host paints and omit `aria-invalid` for `group` and `list`, so a host that paints its own ARIA follows the same rule. When a host starts painting its own ARIA after the field first painted it, the field also takes back the `aria-invalid` it wrote on the controls that host holds. Mark the controls such a group holds from `field.invalid`:

```tsx
<div role="group" {...fieldAria(field, 'group')}>
	<input aria-label="Hours" aria-invalid={field?.invalid ? 'true' : undefined} />
</div>
```
