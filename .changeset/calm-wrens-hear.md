---
'@ecopages/radiant-ui': minor
---

App handlers inside components now run, and component hosts hear only their own value events. Upgrade `@ecopages/jsx`, `@ecopages/radiant` and `@ecopages/radiant-ui` together. This needs the `on:*` listeners on the element that `@ecopages/jsx` adds in the same release.

- `on:click`, `on:input` and `on:change` work on your own elements inside a select or combobox popup, portaled or not, and `on:click` works on `RuiSelectClear`, `RuiComboboxClear` and `RuiTagRemove`.
- `onClick` on a `RuiButton` toggle inside `RuiToolbar` now runs, and sees the new `aria-pressed`. The toolbar writes the pressed state after the button's listeners, so `stopPropagation()` in that handler leaves other exclusive toggles pressed. Toggle clicks now also reach listeners above the toolbar, which the toolbar used to stop.
- `input` and `change` from parts inside a select, combobox, date field or date range picker no longer reach listeners on its host, apart from those of a search text box. Listen for the host's own events and read `event.target.value`.
- A dialog still closes, and a menu button or menubar still chooses an item, when your `onClick` removes the element it was clicked on.

Check in your app: your `onClick` now runs before the component reacts, so a select trigger still reads `aria-expanded="false"`, `stopPropagation()` there stops the component, and disabling a menu item there stops it from being chosen.
