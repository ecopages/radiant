---
'@ecopages/radiant-ui': patch
'@ecopages/radiant-themes': patch
---

Fix the accessibility violations axe finds in component markup, and raise the contrast of muted text to 4.5:1 in every theme.

Markup and names that change:

- A selected `RuiTag`, and each chip of a multiple `RuiSelect` or `RuiCombobox`, carries `data-selected` in place of `aria-selected`. Restyle custom CSS or update queries that used `[aria-selected]` on a tag. A selected tag of `rui-tag-group` also has `aria-description="Selected"`.
- `rui-field` and `fieldAria` write no `aria-required` on a `group` or `list` target. Date segments carry it instead. A checkbox group or tag group has no control that can, so say in its label that it is required.
- `RuiButtonGroup` has no `aria-orientation`.
- `RuiCalendar` puts `role="grid"` around the weekday headers and the week rows (`[data-calendar-grid]` is now its `rowgroup`), and sets `aria-multiselectable` on that grid.
- `RuiTree` list items have `role="none"`. Add it to the `li` elements of your own tree markup.
- The date popups are named "Choose date" and "Choose date range", and a `RuiPopover` dialog is named after its trigger, unless you give it an `aria-label` or `aria-labelledby`, also after it connected. Server-rendered date segments of a required or invalid `RuiField` already carry `aria-required` or `aria-invalid`.
- A selected day of a neighbouring month in `RuiCalendar` is no longer faded.
- The carousel rotation button is named `Play rotation` whether or not it rotates, in place of `Start rotation` and `Pause rotation`; `aria-pressed` carries the state.
- The command palette trigger's name includes the shortcut hint it shows.

Muted text mixes `--on-surface` by `--rui-text-muted-mix` in place of `--opacity-muted`, which still styles disabled states.
