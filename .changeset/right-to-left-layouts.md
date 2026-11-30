---
'@ecopages/radiant-ui': patch
---

Render and operate components in right-to-left layouts.

- Component stylesheets use logical properties and Tailwind's logical utilities, so margins, padding, borders, corners, insets and text alignment mirror under `dir="rtl"` with no extra class: the alert stripe and close button, the dialog close button, submenu indicators, tree indents, table and grid separators, input group and number field dividers, the switch thumb, calendar range ends and the docs navigation. Checkbox, radio and knob marks are centred without a physical offset. Themes that override these with `left` or `right` still win in a left-to-right layout.
- Motion along the inline axis follows the direction: the carousel brings the next slide in from the inline end, the mobile sidebar slides in from its own edge, and the tree and treegrid carets point to the inline end. A toaster at `start` or `end` sits on the inline side and swipes out toward that screen edge, and a `center` toaster is centred without a transform.
- `RuiIconChevronLeft` and `RuiIconChevronRight` mirror in a right-to-left layout through the new `rui-icon--directional` class, so pagination arrows point the way they move, and the sidebar trigger's collapse and expand glyphs mirror too. Other icons keep their orientation.
- `RuiPlacement` accepts `inline-start` and `inline-end` sides, with `-start` and `-end` alignments, resolved against the anchor's direction; `left` and `right` placements are unchanged. `computeFloatingCoords` and `computeFloatingPosition` take the direction as an optional last argument (`'ltr'` by default), and the resolved placement names the physical side: `FloatingPositionResult.placement` and `applyFloatingPosition` now return the new `RuiPhysicalPlacement` type, exported with `FloatingDirection`.
- `MenuTreeController` opens a submenu at the inline end of its item (`inline-end-start`), so in a right-to-left `RuiMenuButton` or `RuiMenubar` ArrowLeft opens a submenu to the left and ArrowRight closes it.
- The `RuiSidebar` resize handle reads a drag from the pane's own edge and mirrors ArrowLeft and ArrowRight in a right-to-left layout, as `RuiWindowSplitter` does.
- `SortableController` swaps Left and Right when the container an item was lifted from is right to left, so a lifted tag in a reorderable `RuiTagGroup` moves toward the arrow pressed, and its drop marker sits on the side the tag lands.
