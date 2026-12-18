---
'@ecopages/vite-plugin-radiant': patch
'@ecopages/storybook-radiant-vite': patch
---

Start Storybook with only the required peers installed. Importing `@ecopages/vite-plugin-radiant` no longer needs `nitro`, and `@ecopages/storybook-radiant-vite` now depends on the Babel packages its decorator lowering uses. `radiant({ decorators: 'babel' })` also resolves its Babel plugins from the plugin package, so it no longer fails with `Cannot find package '@babel/plugin-syntax-typescript'` when the project cannot resolve them itself, as under pnpm without its `.bin` shim.
