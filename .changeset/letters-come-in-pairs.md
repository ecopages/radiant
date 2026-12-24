---
'@ecopages/vite-plugin-radiant': patch
---

Rendering a document no longer throws when its text holds two low surrogates in a row. `parse5` is now 8.1.1, which fixes GHSA-wp8c-jm64-5g84.
