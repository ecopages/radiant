---
'@ecopages/jsx': patch
'@ecopages/radiant-ui': patch
---

Render the `RuiTextarea` value as native textarea content so it is available before hydration. Preserve leading line breaks in server-rendered textarea content and keep pre-hydration edits when the authored value uses CRLF line endings.
