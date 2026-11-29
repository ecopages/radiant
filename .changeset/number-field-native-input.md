---
'@ecopages/radiant-ui': minor
---

Rebuild Number Field on a native `<input type="number">`. The input keeps its `name`, `value`, `min`, `max` and `step` on the server and in the browser and submits itself, so the browser owns number entry, step and range validation, the step base, the spin buttons, the keyboard and locale display. The host binds its props to the input, keeps `value` in step with what the visitor types or steps to, and keeps a number typed before the script loaded. Stepper buttons call `stepUp()` or `stepDown()` on the input and dispatch `input` and `change`. The host is no longer form-associated.

Breaking: remove the `locale`, `formatOptions`, `commitBehavior`, `wheelDisabled` and `defaultValue` props, the locale text mode and the custom snapping and clamping, and the `formatNumber`, `parseNumber`, `parseFormatOptions`, `getNumberFormatter`, `formatEditableNumber`, `snapToStep`, `isOnStep` and `isWithinRange` helpers from `@ecopages/radiant-ui/helpers` (`resolveLocale` stays). The default view renders the input alone, so the native spin buttons show; compose `RuiNumberFieldSteppers` for buttons and hide the spin buttons in your own CSS.
