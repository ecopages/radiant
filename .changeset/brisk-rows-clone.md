---
'@ecopages/jsx': patch
---

Creating rows takes about half the script time it did, and about half the memory allocated per row.

- A new row is cloned with its constant attributes and text in place, and only the values that differ are written.
- A new list item enters the page in one insertion, together with its markers.
