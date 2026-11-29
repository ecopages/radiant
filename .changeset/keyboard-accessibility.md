---
'@ecopages/radiant-ui': patch
---

Follow the WAI-ARIA keyboard patterns in collections.

- Typing a character in `RuiListbox`, `RuiSelect`, `RuiMenuButton`, `RuiMenubar` and `RuiTree` moves to the next item whose label starts with it, and characters typed within half a second match a prefix: in a select of countries, typing `sw` makes `Sweden` the active option. One character typed again moves to the next item that starts with it. Matching ignores case and accents, and never runs in a text field or with Alt, Ctrl or Meta held. A closed `RuiSelect` opens on the match; one with a search field leaves the characters to the field.
- `RovingController` takes `typeahead: { getLabel }`, off by default, and `MenuTreeController` finds menu items by typing. New helpers `createTypeahead`, `isTypeaheadKey`, `DEFAULT_TYPEAHEAD_TIMEOUT_MS` and `textStartsWith`.
- In a right-to-left layout, Left and Right follow the writing direction. `RovingController` mirrors them for a horizontal collection whose target is right to left, so in `RuiTabs`, `RuiToolbar` and `RuiMenubar` ArrowLeft moves to the next item; `resolveNext` still sees the key as pressed. `RuiTree` and `RuiTreegrid` expand on ArrowLeft and collapse on ArrowRight, `RuiGrid`, `RuiTable`, `RuiCalendar`, `RuiDateInput` and the carousel indicators move the other way, and `RuiWindowSplitter` moves its separator, and reads a drag, from the right edge. A horizontal `RuiSlider` runs from right to left: the thumbs sit from the right edge, a drag reads from it, and ArrowLeft increases the value. New `isRtl(element)` and `logicalArrowKey(key, element)` in the controllers entry.
