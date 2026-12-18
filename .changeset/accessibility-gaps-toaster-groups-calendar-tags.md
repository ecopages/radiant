---
'@ecopages/radiant-ui': patch
---

Close four accessibility gaps:

- A further `rui-toaster` on the page names its region `Notifications 2`, `Notifications 3` and so on, so each landmark has its own name. A single toaster is still `Notifications`.
- A required `rui-checkbox-group` in a `RuiField`, and a `rui-tag-group` that is `required` or in a required `RuiField`, says so in the description of its group or list with a hidden `Required` text, after the descriptions already there.
- Every month of a multi-month `RuiCalendar` has weekday column headers. Those after the first are visually hidden by the new `rui-calendar__weekdays-assistive` class of `calendar.css`.
- A selected tag keeps the `Selected` start of its `aria-description` when a render rewrites or removes the authored one. One with an `aria-describedby`, which overrides `aria-description`, is also described by a hidden `Selected` text, before your ids.

Moving focus to a radio group field, as `focusField` does after a failed submit, lands on the checked radio instead of the first enabled one.
