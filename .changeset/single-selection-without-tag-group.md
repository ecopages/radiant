---
'@ecopages/radiant-ui': patch
---

A single select or combobox no longer loads the tag group element, its reorder code or the chip list, which makes `@ecopages/radiant-ui/select` and `@ecopages/radiant-ui/combobox` about 27 KiB smaller each, minified.

A multiple select or combobox loads the code that paints its chips on demand, so the chips are painted shortly after the element connects instead of as it connects. Importing `@ecopages/radiant-ui/select` or `@ecopages/radiant-ui/combobox` no longer defines `rui-tag-group`: import `@ecopages/radiant-ui/tag-group` to use that element.
