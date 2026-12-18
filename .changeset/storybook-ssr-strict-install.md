---
'@ecopages/vite-plugin-radiant': patch
'@ecopages/storybook-radiant-vite': patch
---

`ssr-hydrate` and `ssr-static` stories now render under a strict `node_modules` layout, such as pnpm's, without `@ecopages/vite-plugin-radiant` as a direct dependency. The main entry of the plugin now type-checks with `skipLibCheck: false` when `nitro` is not installed, and `engines` states the Node versions its Vite peer runs on, `^20.19.0 || >=22.12.0`, in place of `>=18`.
