---
'@ecopages/radiant-ui': patch
'@ecopages/radiant-themes': patch
---

Switch theme colors on `color-scheme`. Every color that differs in dark mode is now a `light-dark()` pair, so a theme follows the system with no script, `.dark` and the new `.light` pin the scheme, and a site with another dark-mode marker (such as `[data-theme='dark']` or a Tailwind `@custom-variant`) only needs to set `color-scheme` on an ancestor. A theme switch that only removed `.dark` for light mode now leaves the page following the system: add `.light`, or set `color-scheme: light`, to pin it. The audio visualizer resolves a theme color through a hidden probe, because a canvas cannot draw with a `light-dark()` pair.
