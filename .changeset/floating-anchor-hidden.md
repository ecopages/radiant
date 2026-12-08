---
'@ecopages/radiant-ui': patch
---

Hide an open popup while its anchor is out of view. A select, combobox, menu, popover or tooltip whose anchor is scrolled out of the viewport, or clipped by an ancestor's overflow, no longer stays pinned to the edge of the screen: it stays open with `visibility: hidden` and `data-anchor-hidden`, and shows again when the anchor scrolls back into view.
