---
'@ecopages/radiant-ui': minor
---

Server markup has the same ids on each request.

- The ids components generate, such as those of a combobox's input and list, were random in each server render, so a page never gave the same HTML twice. They now follow the place of the component in the render when the integration that renders the page passes an `idPrefix`. `uniqueId()` does the same.
- When server markup is in a page twice, the components give the second copy ids of its own.
- After hydration the trigger and the search field of a server-rendered `RuiSelect` point `aria-controls` at its list again.
- A `<label>` right before a server-rendered `RuiCombobox` or `RuiDateField` names the control again after hydration, so a click on the label focuses it.
- Requires `@ecopages/jsx` and `@ecopages/radiant` with `createRenderId`.
