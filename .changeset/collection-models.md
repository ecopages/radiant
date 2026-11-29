---
'@ecopages/radiant-ui': patch
---

Give tree and treegrid rows their level and position, from one tree model.

- `RuiTreegrid` renders its rows flat in reading order, each with `aria-level`, `aria-setsize` and `aria-posinset`, so a screen reader announces a child row as "level 2, 2 of 3". A collapsed row hides the rows under it. Custom markup lists child rows after their parent with a higher `aria-level` instead of nesting them in rowgroups; the host derives `data-depth`, `--rui-treegrid-depth`, `aria-setsize` and `aria-posinset` from it. The `rui-treegrid__group` class is gone.
- `RuiTree` with `nodes` writes `aria-level`, `aria-setsize` and `aria-posinset` on every item.
- New helpers `createTreeCollection`, `treeFromNested`, `treeCheckedStates` and `toggleTreeChecked`: parent, level, position, children, descendants, ancestors and visible rows of a flat node list, and checked state with the `leaf`, `trunk`, `branch` and `independent` strategies. New DOM utilities `readTreeHierarchy`, `visibleTreeItems` and `syncTreeExpanded` read a tree host's items into that model.
