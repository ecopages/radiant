---
'@ecopages/radiant-ui': patch
---

Keep the `pattern` rule of `RuiField` through server rendering. A `RegExp` reached the client as `{}`, so the hydrated field did not validate it. It now keeps its source, flags and message.
