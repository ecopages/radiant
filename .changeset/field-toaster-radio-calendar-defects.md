---
'@ecopages/radiant-ui': patch
---

Fix these defects:

- After `setItems()`, a `RuiField` moves the tag group's label, description, error and `Required` text to the visible list, not the hidden authored one.
- `RuiField` keeps the ids you list in a control's `aria-describedby`, and adds and removes only its own after them, keeping one that only starts with `rui-field-`.
- A `rui-toaster` with a `container` no longer leaves a toast subscription behind when it disconnects.
- A radio added after `rui-radio-group` connects takes the group's `name`, `checked` and `disabled` at once.
- Each month grid of `RuiCalendar` is named by its month and year.
- `fieldContext` gives consumers a hydrated `rules.pattern` as a `RegExp`, as its type says, not as `{ source, flags }`.
