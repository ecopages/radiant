---
'@ecopages/radiant': patch
---

A mapped `this.$` binding, such as `this.$.value.map(format)`, projects once per change however many places render it, instead of once per place. A binding rendered by 1000 elements updates about 20x faster.
