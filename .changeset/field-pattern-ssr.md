---
'@ecopages/radiant-ui': patch
---

Keep the `pattern` rule of `RuiField` through server rendering. A `RegExp` reached the client as `{}`, so the hydrated field did not validate it. It now keeps its source, flags and message. Server-rendered rules also reach a field whose element was defined before the browser finished parsing its markup, which used to drop all of them.
