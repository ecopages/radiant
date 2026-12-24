# Storybook

One Storybook for `@ecopages/radiant-ui` (the `UI` section) and `@ecopages/radiant-blocks` (the `Blocks` section). The stories live next to the code of each package; this app holds only the setup.

```bash
pnpm dev:ui                                               # from the repository root
pnpm --filter @ecopages/storybook-app test:all            # build, then run every story
pnpm --filter @ecopages/storybook-app test:ssr:smoke      # server rendering, a few stories
pnpm --filter @ecopages/storybook-app build-storybook     # static build
```

Helpers that stories import as `@sb/*` belong to `packages/radiant-ui/test`.
