---
'@ecopages/radiant-ui': patch
---

Add `RuiCommandPalette` (`@ecopages/radiant-ui/command-palette`), a search-engine-agnostic command palette: a trigger opens a modal dialog with an accessible combobox input and grouped results, calls your `search(query, { signal })` with a debounce and a guard that drops out-of-date results, and emits `rui-select` without navigating. It also adds `highlightText` and `splitHighlight` for `<mark>` highlighting, and `RuiIconSearch` (from `@ecopages/radiant-ui/icons`).
