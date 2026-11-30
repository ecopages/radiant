---
'@ecopages/radiant': patch
---

A form-associated element that the browser restores before its first update resets to the value it was authored with, not to the restored one or the class default, including when its attributes are set after it was created. `RadiantElement` gains a protected `adoptAuthoredAttributes()`, which a host with authored state outside its props overrides to adopt that state before the reset value is captured.
