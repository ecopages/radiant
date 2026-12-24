---
'@ecopages/radiant-blocks': patch
---

Blocks use the `@ecopages/radiant-ui` components for what radiant-ui already has, so themes style them the same way: the slider arrows are `RuiButton`s, questions and the chronicle fold are `RuiDetails`, a link list is a `RuiItemGroup`, a plan's badge is a `RuiBadge` and a filled invite is a `RuiCard`.

These blocks need more stylesheets than before; `@ecopages/radiant-blocks/style-dependencies` lists them. `RbLinkListMedia` draws a `div`.
