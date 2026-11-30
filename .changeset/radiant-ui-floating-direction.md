---
'@ecopages/radiant-ui': patch
---

Align floating surfaces with the anchor's inline start in right-to-left layouts, and keep a portaled surface's direction.

- On `top` and `bottom`, `-start` and `-end` now align with the anchor's inline start and end, so in a right-to-left layout a `bottom-start` `RuiMenuButton`, `RuiSelect` or `RuiPopover` wider than its trigger lines up with the trigger's right edge and grows to the left. The resolved placement stays physical: `data-placement`, `applyFloatingPosition` and `computeFloatingPosition` report `bottom-end` for it, and the enter transition scales from that edge. This changes where these placements land on right-to-left pages; left-to-right placements are unchanged.
- `PortalController` gives a portaled node the direction of its old place, as `dir="rtl"` or `dir="ltr"`, when an ancestor has a `dir` attribute, and removes it on `destroy()`. The new optional `getDirectionSource` config takes the direction from another element; `PopoverController` passes the anchor. A popover opened from a `dir="rtl"` section of a left-to-right page, or from an external anchor in one, lays out right to left, and `:dir(rtl)` rules match it.
