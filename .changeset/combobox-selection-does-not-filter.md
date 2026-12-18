---
'@ecopages/radiant-ui': patch
---

A single-mode `rui-combobox` with a selection opens with every option and the selected one marked, instead of only the selected one. Filtering starts once the text in the input is edited. The first Arrow Up or Arrow Down press over the selected label moves to the selected option. The combobox marks that input with `data-rui-selection-text`, which `rui-autocomplete` reads as an empty query.
