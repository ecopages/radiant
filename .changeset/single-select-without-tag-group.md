---
'@ecopages/radiant-ui': patch
---

A single select no longer loads the tag group element, its reorder code or the chip list, which makes `@ecopages/radiant-ui/select` about 27 KiB smaller minified.

A multiple select loads the code that paints its chips on demand, so the chips are painted shortly after the select connects instead of as it connects. Importing `@ecopages/radiant-ui/select` no longer defines `rui-tag-group`: import `@ecopages/radiant-ui/tag-group` to use that element.
