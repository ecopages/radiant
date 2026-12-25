---
'@ecopages/jsx': patch
---

A custom element inside another element's view keeps its server nodes when the page hydrates, also with several children, an empty child, a list, or text next to an element. Before, only an element with a single child element was kept. Others were made anew, and the text, files and focus a reader had put in their fields were lost. Nodes the element added itself, such as a live region, stay too, unless they cannot be told from its children.
