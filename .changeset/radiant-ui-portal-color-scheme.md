---
'@ecopages/radiant-ui': patch
---

Keep the color scheme of a nested region on a portaled surface. `PortalController` sets the `color-scheme` the node resolved in its old place inline when its container resolves another one, and removes it when the node goes back, so a `RuiPopover`, `RuiSelect`, `RuiCombobox` or other portaled surface opened from a `color-scheme: dark` region of a light page (or a light region of a dark page) resolves the region's theme colors, whatever set the region's scheme. It still carries the `dark` class.
