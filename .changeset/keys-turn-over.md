---
'@ecopages/jsx': patch
---

A changed `key` on a single child now gives a new element, as it does in a list: `<Chat key={person.id} />` starts anew for each person. Before, the element and its state stayed. Leave the key out, or keep it the same, to keep the element.
