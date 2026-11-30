---
'@ecopages/radiant-ui': patch
---

Describe how a form reads whether a visitor edited a control as the code reads it: a native control against its markup defaults, a host that is not form-associated through its marked inputs, a form-associated host only by `:state(restored)` and never through its inner inputs, and an undefined custom element not at all until it upgrades.
