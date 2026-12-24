# @ecopages/radiant-ui

Accessible light-DOM UI components built with [`@ecopages/radiant`](https://www.npmjs.com/package/@ecopages/radiant) and `@ecopages/jsx`, documented in Storybook.

Custom elements use the **`rui-*`** tag prefix. Public TypeScript / JSX exports use the **`Rui*`** prefix.

This project is **not a React app**. JSX compiles through `@ecopages/jsx`.

## Packages

| Path                                                            | Role                                                                                                                                                                                                    |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/ui`                                             | **`@ecopages/radiant-ui`** component library (APG-oriented widgets)                                                                                                                                     |
| `src/lib`, `src/contract`                                       | Shared helpers built as entries (`cx`, `aria`) or used by components, the form state logic in [`src/lib/form`](./src/lib/form/README.md); cross-component host contract tests                           |
| `src/controllers`                                               | [Primitives catalog](./src/controllers/README.md): public `@ecopages/radiant-ui/controllers` and `@ecopages/radiant-ui/helpers` entries. The reusable controllers and helpers components are built from |
| [`@ecopages/storybook-radiant-vite`](../storybook-radiant-vite) | Storybook framework for Radiant (client + SSR → hydrate)                                                                                                                                                |
| `src/components/client`, `src/components/ssr`, `src/stories`    | Framework dogfood demos (not the published UI catalog)                                                                                                                                                  |

Framework documentation (API, SSR contract, Vitest, limitations):  
**[../storybook-radiant-vite/README.md](../storybook-radiant-vite/README.md)**

Library overview and conventions: Storybook **Introduction** (`src/components/ui/Introduction.mdx`). Component authoring: [`src/components/ui/README.md`](./src/components/ui/README.md).

## Develop

```bash
pnpm install
pnpm dev:ui   # from the repository root: Storybook lives in apps/storybook
```

Open the URL Storybook prints (default port `6006`).

### Checking layout and styles

- **Automated (CI-friendly):** `pnpm --filter @ecopages/storybook-app test` runs each story’s `play` function in a real browser (Vitest + Playwright). Layout helpers live in `test/layout-assertions.ts` (overflow, `--text-control-input` font size, popover viewport bounds) — see `Components/DateRangePicker` → **NarrowLayout**. The shared typography file defines the type scale and input sizing; each complete theme supplies `--font-sans`, `--font-heading`, and `--font-mono`.
- **Manual:** run `pnpm dev:ui` and use the browser’s responsive mode or resize the preview; no third-party visual service required. The **Direction** toolbar item sets `dir="rtl"` on the preview document to check a right-to-left layout.
- **Right to left:** `component-logical-properties.ssr.test.ts` fails when a stylesheet under `src/components` or `packages/radiant-themes/src` uses a physical inline property or utility (`margin-left`, `pl-`, `right-`, `text-left`) or a four-value spacing shorthand with different right and left values; see [`DESIGN.md`](./DESIGN.md#right-to-left).
- **Pixel snapshots (optional):** Vitest browser mode supports Playwright `toHaveScreenshot()` with baselines committed in the repo if you want image diffs without Chromatic.

Useful scripts:

```bash
pnpm run test            # every Vitest project of this package: unit, autoplay-policy, media, built-package, ssr
#                          (`autoplay-policy` runs *.policy.test files with the autoplay policy on; `media` runs *.media.test files with a fake capture device)
pnpm run typecheck
pnpm run lint
pnpm run build:lib       # generate exports + build JS/types + compile CSS
```

The stories are tested from [`apps/storybook`](../../apps/storybook/README.md).

```bash
# Each with `pnpm --filter @ecopages/storybook-app` in front
test            # Story interaction/render tests (CI)
test:ssr:smoke  # SSR smoke (8 stories × client/ssr-static/ssr-hydrate; runs on PRs)
test:ssr        # Full UI/Components/* SSR matrix (run on demand)
```

`test` runs stories through the Vitest addon (no Storybook dev server). `test:ssr:smoke` and `test:ssr` spawn Storybook, visit stories in Playwright, and fail on `.radiant-ssr-error` banners or disallowed page errors. For stories expected to mount, the harness waits briefly for content or an SSR error banner before checking the result. Empty mounts fail only for stories listed in `apps/storybook/scripts/storybook-ssr-harness.ts` (`expectsMount` / `allowEmptyMount`). Both also fail on any console error, which includes a throwing `play` function. A static preview renders in an iframe and runs no script, so a `play` function that queries the canvas returns early with `isStaticSsrPreview` (`src/lib/storybook-ssr.ts`).

Published CSS under `dist/` is **already compiled** (Tailwind `@apply` resolved). Theme and token values remain CSS custom properties so apps can swap themes at runtime. The package does not minify CSS. Published declaration imports are rewritten to package-relative paths during `build:lib`, and `test:package` rejects unresolved source aliases.

Entries are code-split: a module imported by several entries, such as the field control protocol or a component class, is emitted once into `dist/chunks/` and listed in `sideEffects`. This keeps module state, like the `registerFieldControl` registry, and `instanceof` checks between entries on one copy. Chunk names are content hashes and must not be imported; use only the documented entries. Without a bundler, the root `index.js` loads many chunk files. `src/built-package/*.test.ts` import `dist/` and run in their own `built-package` vitest project, which the `unit` project excludes. Its `globalSetup` (`test/built-package.global-setup.ts`) checks that `dist/` and `dist/chunks` exist and are newer than the shipped sources, and the project's tests fail with `pnpm --filter @ecopages/radiant-ui build:lib` as the fix; a bare `pnpm test` without a build still runs the other projects. The freshness check compares mtimes, so a formatting-only source edit also asks for a rebuild. `test:all` builds first; `test:prebuilt` runs the same tests without the build, after `pnpm run build:all` (the pre-commit hook runs it). `build:lib` also bundles entries with esbuild to confirm the `chunks/*.js` `sideEffects` glob keeps the registrations, that each control entry carries its field adapter, that a bundle holds none for controls it does not import, and that a single select or combobox loads neither the tag group nor the chip list, and `test:package` fails when a `dist/chunks` file matches no `sideEffects` glob.

`@ecopages/radiant-ui/controllers` and `@ecopages/radiant-ui/helpers` are built from `src/controllers.ts` and `src/helpers.ts` and are named so the `**/index.js` `sideEffects` entry does not match them: a bundler can drop every export a consumer does not import. Chunks they share match the `chunks/*.js` entry, which keeps the chunk files but still removes unused declarations inside them. `test:package` bundles one export from each entry, asserts the others are absent, and imports `helpers` in Node without a DOM.

Component entries register their nested custom elements as well as their own host. The package's `sideEffects` list preserves source `*.script.ts` / `*.script.tsx` registration modules during the library build and built `index.js` entries during consumer bundling. Removing those source side effects can leave nested Derived Trees as empty tags during SSR. `build:lib` runs `test:package` against isolated imports of the built date compositions and sidebar trigger to verify registration and server-rendered markup.

## Using radiant-ui

Form controls integrate with native forms and `RuiForm`. The built-in store skips disabled controls, and named Select, Combobox, standalone Listbox and standalone Tag Group hosts submit through native `FormData` after upgrade. See the [form protocol and store docs](./src/lib/form/README.md).

`RuiInput` supports pattern masks with caret tracking across literals, partial fixed prefixes, and optional separators. It formats and publishes IME text once when composition ends. See the [input documentation](../../apps/radiant-ui/src/content/components/forms/input.mdx) and the [mask helpers](../../apps/radiant-ui/src/content/components/helpers/mask.mdx).

`Rui*` JSX props remain camelCase. In direct custom-element HTML, camelCase `@prop` names use kebab-case attributes (for example, `mobileBreakpoint` is `mobile-breakpoint`).

```ts
import '@ecopages/radiant-ui/themes/default';
import '@ecopages/radiant-ui/styles.css';
import '@ecopages/radiant-ui/disclosure';
import { RuiDisclosure, RuiDisclosureGroup } from '@ecopages/radiant-ui/disclosure';
import { RuiButton } from '@ecopages/radiant-ui/button';
```

Radiant UI ships one accessible default theme: Radiant Default with near-Zed spacing (28, 32, and 36px controls, 14px text), a restrained control radius (4.2px at the default 0.7 scale), flat controls,
and light translucent borders (11%). Optional complete themes and named compact variants such as GitHub Compact, Vercel,
Material Design, High Contrast, Windows 95, Mac OS Classic, macOS, and Zed live in
[`@ecopages/radiant-themes`](../radiant-themes/README.md). The default's OKLCH color families can be retuned by
overriding `--rui-primary`, `--rui-secondary`, and `--rui-neutral` after importing the theme. `--rui-density`,
`--rui-neutral-tint` (how strongly the greys carry the neutral hue, default 1.3), `--rui-radius-scale` (default 0.7), and
`--rui-border-alpha` (default 11%) complete its tuning surface. Optional themes set their own
shape, spacing, typography, and component details. The default responds to reduced-motion, increased-contrast, and
forced-colors preferences. Its colors are `light-dark()` pairs, so it follows the `color-scheme` of the element a
component sits in: the page follows the system by default, `.dark` and `.light` pin it, and any other dark-mode marker
works by setting `color-scheme` (see Dark mode in the `@ecopages/radiant-themes` README).

Or register every custom element from the root entry (still load theme + styles separately):

```ts
import '@ecopages/radiant-ui/themes/default';
import '@ecopages/radiant-ui/styles.css';
import '@ecopages/radiant-ui';
```

Base bundle (Tailwind, shared utilities and the default theme; component styles still come from `styles.css`):

```ts
import '@ecopages/radiant-ui/radiant-ui.css';
```

Design tokens and themes: see [`DESIGN.md`](./DESIGN.md). Agent working rules: [`AGENTS.md`](./AGENTS.md).

## Story map

- **Components/** — `radiant-ui` catalog (`src/components/ui`)
- **Client/** — framework demos ported from Radiant `playground/vite`
- **SSR/** — framework demos ported from Radiant `playground/vite-nitro`
