---
'@ecopages/radiant-ui': patch
---

Give tree and treegrid rows their level and position, from one tree model.

- `RuiTreegrid` renders its rows flat in reading order, each with `aria-level`, `aria-setsize` and `aria-posinset`, so a screen reader announces a child row as "level 2, 2 of 3". A collapsed row hides the rows under it. Breaking: custom markup lists child rows after their parent with a higher `aria-level` instead of nesting them in rowgroups; the host derives `data-depth`, `--rui-treegrid-depth`, `aria-setsize` and `aria-posinset` from it. The `rui-treegrid__group` class is gone: style rows by `data-depth`, `--rui-treegrid-depth` or `[aria-level]`, and hide nothing yourself, because the host hides the rows under a collapsed one.
- `RuiTree` with `nodes` writes `aria-level`, `aria-setsize` and `aria-posinset` on every item.
- New helpers `createTreeCollection`, `treeFromNested`, `treeCheckedStates` and `toggleTreeChecked`: parent, level, position, children, descendants, ancestors and visible rows of a flat node list, and checked state with the `leaf`, `trunk`, `branch` and `independent` strategies. New DOM utilities `readTreeHierarchy`, `visibleTreeItems` and `syncTreeExpanded` read a tree host's items into that model.

Extend a multiple selection with Shift and select all, through one selection controller.

- In `RuiListbox`, `RuiTable` and `RuiTagGroup` with multiple selection, Shift+click and Shift with an arrow select the range from the last item chosen or toggled, skipping disabled items, and Ctrl+A (Cmd+A on macOS) selects every enabled item. Single mode ignores them.
- New `SelectionController` in `@ecopages/radiant-ui/controllers`, which holds the anchor and maps clicks and keys to the selection, and new helpers `toggleSelection`, `extendSelection` and `selectAllState`. The table's select-all checkbox reads its state from `selectAllState`.
