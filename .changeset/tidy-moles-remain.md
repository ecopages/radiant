---
'@ecopages/jsx': patch
---

- A new `on:*` function takes the old one's place among the element's listeners. It used to move behind listeners added after it, and a handler replaced during dispatch ran neither the old function nor the new one.
- The nodes after a keyed list keep their own hydration markers. An element root was left with `data-radiant-jsx-bind-*` attributes, and a fragment root was rebuilt instead of hydrated.
