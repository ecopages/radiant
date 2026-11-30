---
'@ecopages/radiant-ui': patch
---

The `RuiSidebar` resize handle's Left and Right move the separator, as a drag and `RuiWindowSplitter` do. A `side="right"` pane now widens on ArrowLeft and narrows on ArrowRight in a left-to-right layout, which reverses the keys for those sidebars; in a right-to-left layout the keys mirror, so ArrowLeft widens a `side="left"` pane and narrows a `side="right"` one.
