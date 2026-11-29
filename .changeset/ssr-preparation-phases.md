---
'@ecopages/radiant': minor
---

Breaking: `registerSsrPreparationCallback` and `runSsrPreparationCallbacks` take a named phase instead of a boolean, and a callback registered with `true` or `false` never runs: `'beforeOnUpdated'` where you passed `true`, and `'afterOnUpdated'`, which is the default, where you passed `false` or nothing. Add the `'beforeAuthoredChildren'` phase, whose callbacks run before a host's Authored Children are built, so descendants can read context published from host props. The SSR bridge runs it. Export the `SsrPreparationPhase` type from `@ecopages/radiant` and `resolveSsrContextValue` from `@ecopages/radiant/context`. Export `warnOnceInDevelopment` from `@ecopages/radiant/helpers/dev-warnings`; the development-warning switch and the function-skip check behind it stay internal and are not part of the export map.
