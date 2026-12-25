---
'@ecopages/jsx': patch
---

`hydrate()` now keeps the server markup of a view that has no attribute or event on a plain element, such as `<div><RuiComposer label="Message" /></div>`, and corrects what differs in place. The server writes no hydration marker for such a view, and before, its markup was rendered anew, so the text, files and focus a reader had put in its fields were lost. Markup without markers that has an attribute on a plain element did not come from the server for this view, such as `<div class="spinner">`, and is still replaced.
