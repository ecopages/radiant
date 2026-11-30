---
'@ecopages/radiant-ui': patch
'@ecopages/radiant-themes': patch
---

Switch theme colors on `color-scheme`. Every color that differs in dark mode is now a `light-dark()` pair, so a theme follows the system with no script, `.dark` and the new `.light` pin the scheme, and a site with another dark-mode marker (such as `[data-theme='dark']` or a Tailwind `@custom-variant`) only needs to set `color-scheme` on an ancestor. Breaking: with no marker the page follows the system, so a page that never set `.dark` turns dark on a dark system. Migrate:

- A light-only site sets `color-scheme: light` on `:root`, or `class="light"` on `<html>`.
- A theme switch that only removed `.dark` for light mode adds `.light` (or sets `color-scheme: light`) instead, or uses `ColorSchemeController`.
- A custom theme that sets dark values in a `.dark` block gets them only while `.dark` is set, not when the page follows a dark system. Write each color as `light-dark(<light>, <dark>)` instead, as the bundled themes do. The audio visualizer resolves a theme color through a hidden probe, because a canvas cannot draw with a `light-dark()` pair.
