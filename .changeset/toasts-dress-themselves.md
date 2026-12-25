---
'@ecopages/radiant-ui': patch
---

`style-dependencies.json` lists the styles that `toast` and `sidebar` draw in their scripts: those of `button`, and for `toast` also `primitives.css`. An app that imports the styles per component gets the buttons and icons styled.
