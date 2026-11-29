---
'@ecopages/radiant-ui': patch
---

Render Number Field as `type="number"` on the server, so the browser enforces numeric entry and `min`, `max` and `step` before JavaScript loads. The field clamps to the nearest valid step inside `[min, max]`, so a `max` of 10 with a `step` of 3 gives 9 and the posted value passes native validation. When the host connects it adopts a number edited before then, read from the browser's parsed value, and switches to locale-formatted text. Locale-formatted text such as `1.234,57` typed before the script loads is no longer read. The native spin buttons are hidden. The view sets `type="number"` only in server markup, so a rerender in the browser never writes it over the host's text input. Custom `[data-number-field-input]` markup must author `type="number"` in server markup only. A field that only validates renders `step="any"`, and the steppers disable at the highest and lowest value on the step grid.
