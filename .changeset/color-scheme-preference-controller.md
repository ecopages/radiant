---
'@ecopages/radiant-ui': patch
---

Save and apply the color-scheme preference with a controller. `ColorSchemeController` (on the new `PreferenceController`) in `@ecopages/radiant-ui/controllers` saves `system`, `light` or `dark`, sets `color-scheme` on the target (`light dark` for `system`) plus the `.dark` or `.light` class, follows `prefers-color-scheme`, other tabs and other controllers on the same page, and takes its marker from a class, an attribute such as `data-theme`, or an `apply(resolved, target)` function. `colorSchemeBootScript` in `@ecopages/radiant-ui/helpers` returns the inline script that applies the saved scheme before first paint.
