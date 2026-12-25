---
'@ecopages/jsx': patch
---

`hydrate()` now keeps server markup that has no hydration markers, and corrects what differs in place. Before, it rendered such markup anew. The server writes no marker for a view without an attribute or event on a plain element, such as `<div><RuiComposer label="Message" /></div>`, so the text, files and focus a reader had put in its fields were lost. As with markers, an attribute that only the server set stays. Use `render()` to replace the content of a target.
