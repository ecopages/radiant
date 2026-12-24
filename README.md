# Radiant

Radiant is a light-DOM custom-element platform built around visible browser primitives.

Use real custom elements, real DOM events, real attributes, and authored light-DOM children, with `@ecopages/jsx` for TSX rendering and `@ecopages/signals` for renderer-agnostic reactivity.

For repository language, package boundaries, and shared platform concepts, see [CONTEXT.md](./CONTEXT.md). Coding standards for agents: [AGENTS.md](./AGENTS.md).

For more details, [see the docs page](https://radiant.ecopages.app/).

## Packages

- [@ecopages/radiant](./packages/radiant/README.md)
- [@ecopages/jsx](./packages/jsx/README.md)
- [@ecopages/signals](./packages/signals/README.md)
- [@ecopages/radiant-ui](./packages/radiant-ui/README.md)
- [@ecopages/radiant-themes](./packages/radiant-themes/README.md)
- [@ecopages/radiant-blocks](./packages/radiant-blocks/README.md)
- [@ecopages/vite-plugin-radiant](./packages/vite-plugin-radiant/README.md)
- [@ecopages/storybook-radiant-vite](./packages/storybook-radiant-vite/README.md)

Internal tooling (not published): [shared Oxlint rules](./packages/oxlint-config/README.md) and shared TypeScript compiler options in [`tsconfig.base.json`](./tsconfig.base.json), which every workspace `tsconfig` extends. Keep it small: TypeScript replaces object and array options such as `paths`, `lib`, `types`, `include` and `exclude` instead of merging them.

The JSX package README is the source of truth for entrypoint boundaries. In particular, [packages/jsx/README.md](./packages/jsx/README.md) documents when to use `@ecopages/jsx/server` directly, including the SSR hydration binding scope helpers intended for framework integrations that compose one page from multiple server renders.

```sh
bun add @ecopages/radiant @ecopages/jsx @ecopages/signals
```

`@ecopages/jsx` and `@ecopages/signals` are peer dependencies of `@ecopages/radiant`. Radiant and JSX must share one Signals instance.

To try unreleased work, install a canary. Canaries are published on demand only: `gh workflow run release.yml --ref main` publishes the packages that the pending changesets version under the `canary` dist-tag (`pnpm add @ecopages/radiant@canary`), as `<next version>-canary-<UTC datetime>-<short commit>`, once CI has passed on that commit. Pin the exact version for a reproducible install. Details and the release-candidate rule are in [`.agents/skills/changesets/references/project.md`](.agents/skills/changesets/references/project.md#canary-builds).

Maintainers: versioning and publishing live in [`.agents/skills/changesets/`](.agents/skills/changesets/SKILL.md).
