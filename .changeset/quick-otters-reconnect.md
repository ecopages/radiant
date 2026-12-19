---
'@ecopages/radiant': patch
---

- `@onEvent` and `subscribeEvent` handlers removed by `options.signal` or `options.once` no longer leave the host matching every later event for them.
- A `RadiantController` that is disconnected and connected again bridges its `@prop` and `createReactiveProp` host properties again, and takes a value written to the host meanwhile.
- Each event listener uses less memory and connects faster.
