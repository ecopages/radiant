---
'@ecopages/jsx': patch
---

Creating rows and updating signal text take about half the script time they did, or less.

- A new row is cloned with its constant attributes and text in place, and only the values that differ are written.
- A signal child that shows text and changes to other text writes the text node directly.
- A list item that is one plain element no longer has an empty text node before and after it. Check code that counts `childNodes` or steps through `nextSibling` in a list.
- When other code removes a plain list item, or moves it to another parent, the next update of the list puts it back. A node other code inserted beside a plain item stays when the item is removed.
- A signal written in the batch or notification that also disconnects a Radiant host is shown when the host connects again.
