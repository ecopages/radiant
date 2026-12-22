# DESIGN.md — @ecopages/radiant-ui

Design-system contract: tokens, themes, and component styling for `packages/radiant-ui`.

## CSS architecture (two layers)

1. **Theme** — CSS variables (packs + semantic roles). Loaded by the app or Storybook, not by individual component stylesheets.
2. **Components** — BEM-style `.rui-*` classes that consume theme roles, plus a small public `--rui-*` override set per component.

Component CSS must **not** `@import` a theme file.

## Token tiers

### Tier 1 — composable packs (`src/styles/tokens/`)

| Directory                | Purpose                                                                  |
| ------------------------ | ------------------------------------------------------------------------ |
| `colors/rui-default.css` | Radiant UI's seed-derived Radiant Default color scales                   |
| `spacing/<name>.css`     | `--space-*` scale + spacing roles                                        |
| `radius/<name>.css`      | Radius scale + `--radius-control`, `--radius-container`, `--radius-pill` |
| `elevation/<name>.css`   | `--shadow-control`, `--shadow-overlay`, `--shadow-modal`                 |
| `typography/<name>.css`  | Font family, text sizes, weights, leading roles                          |
| `motion/<name>.css`      | `--duration-*`, `--ease-*`, `--press-shift`                              |

The default Radiant Default neutral, primary, and secondary scales ship steps **50–975** and derive from three OKLCH seed variables (`--rui-neutral`, `--rui-primary`, and `--rui-secondary`). `--rui-secondary` defaults to primary's hue plus 40 degrees, an analogous offset that stays clear of the status hues. Error, warning, and success scales use fixed red, amber, and green seeds, so status colors stay recognizable when the seeds change; the info role follows the primary seed. `--color-black` and `--color-white` live in `system.css` (absolute anchors, not a hue pack). The semantic gray utility scale stays **50–950** (Tailwind-shaped); the default theme maps it to Radiant Default neutrals. Optional palettes and their semantic role maps are owned by `@ecopages/radiant-themes`.

Components must **never** reference palette steps (e.g. `--color-havelock-blue-800`) directly.

**Color packs vs `@theme`:** Put palette scales on `:root`, not `@theme`. Tailwind v4 tree-shakes unused `@theme` vars; brand presets only reference palettes via nested `var(--color-*)`, which does not keep them alive. Spacing already follows this split (`:root` values + `@theme` bridge).

**Exports:** Radiant UI exposes one complete theme, `themes/default`, plus foundational tokens. Token/theme sources in `dist/` stay authoring CSS for Tailwind apps (semantic `@theme` remains tree-shakable). The compiled `radiant-ui.css` includes the Radiant Default theme; `styles.css` contains component styles only and assumes a theme import.

### Tier 2 — semantic (`tokens/semantic.css`)

- Theme role maps assign plain roles (`--primary`, …) on `:root`. A role that differs in dark mode is one `light-dark(<light>, <dark>)` value, so there is no separate dark block.
- `@theme` block maps those roles to tree-shakable Tailwind color utilities (`bg-primary`, `text-on-surface`, …).
- There is no separate `semantic.dark.css`.
- Dark applies to any element whose `color-scheme` is `dark`, not only `html`. The root sets `color-scheme: light dark`, so the palette follows the system with no script; `.dark` sets `dark` and `.light` sets `light`, and any other marker (a `data-theme` attribute, a Tailwind `@custom-variant`) works by setting `color-scheme` on the same element. Tokens stay unregistered custom properties (no `@property` with a color syntax), so `light-dark()` resolves where a token is used and a nested region with its own `color-scheme` switches on its own. Only color values can sit inside `light-dark()`: a dark value that is a length, a percentage or a shadow needs a color-valued split instead.
- `semantic.css` registers the `--color-*` aliases with `@theme inline` (utilities read the role token, e.g. `var(--primary)`, where they are used) and declares them again under `:where(:root, .dark, .light)` so `var(--color-*)` readers resolve, including inside a `.dark` or `.light` section that overrides a role. `generate:exports` (part of `build:lib`) writes that second block from the `@theme inline` one; edit only `@theme inline` and commit the regenerated block. Override roles (`--primary`), not `--color-*`.
- App-level aliases declared with a plain `@theme` (such as `--color-background-accent` and `--color-muted` in the docs and radiant-ui apps) hold the role's `light-dark()` value, so they follow `color-scheme` like the roles. Declare an app alias with `@theme inline` if a nested region overrides the role it reads.

Press feedback: `motion/<name>.css` defines `--ease-out-strong` (`cubic-bezier(0.23, 1, 0.32, 1)`) and `--press-shift` (1px, like shadcn's press nudge). `.rui-button` and the shared icon toggle and clear buttons transition only `background-color, color, box-shadow, transform` over `--duration-fast` (the clear button also fades `opacity`: it is transparent at rest and shows while its select or combobox row is hovered or has focus inside, and always on `@media (hover: none)`), and on `:active:not(:disabled)` move down by `--press-shift`; link and `none` buttons do not move. Hover styling sits behind `@media (hover: hover)` so touch devices get no sticky hover. `accessibility.css` sets `--press-shift: 0px` and zeroes durations under `prefers-reduced-motion: reduce`. Classic and native themes (Windows 95, Mac OS Classic, macOS) set `--press-shift: 0px` so controls never move.

Popup, dialog and value motion: `motion/<name>.css` also defines the popup tokens, so a theme or app can tune or disable them on `:root`.

| Token                                                | Default                       | Used by                                                         |
| ---------------------------------------------------- | ----------------------------- | --------------------------------------------------------------- |
| `--popup-scale-from`                                 | `0.96`                        | Floating popups and the dialog surface start at this scale      |
| `--popup-shift`                                      | `4px`                         | Translate toward the anchor (dialog: downward) at the start     |
| `--popup-enter-duration` / `--popup-exit-duration`   | `--duration-fast` / `100ms`   | `.rui-floating`: select, combobox, menus, popover, date pickers |
| `--tooltip-duration`                                 | `120ms`                       | Tooltip fade (opacity only, no scale)                           |
| `--hover-card-enter-duration`                        | `180ms`                       | Hover card enter (exit uses `--popup-exit-duration`)            |
| `--dialog-enter-duration` / `--dialog-exit-duration` | `--duration-normal` / `120ms` | Dialog surface                                                  |
| `--backdrop-duration`                                | `--duration-fast`             | Dialog backdrop fade in (it fades out over the dialog exit)     |
| `--check-duration`                                   | `min(120ms, --duration-fast)` | Checkbox check and radio dot scale-in from 0.6                  |

All of it uses `--ease-out-strong`. Exits are always shorter than enters.

- **Floating popups** (`shared/floating.css`) toggle `hidden`. Enter uses `@starting-style` (`opacity: 0`, `scale(--popup-scale-from)` plus a `--popup-shift` translate toward the anchor); the `hidden` state is the exit, and `display` transitions with `allow-discrete` so the exit plays before `display: none`. The scale is origin-aware: `transform-origin` and the shift follow `data-placement` (`bottom-start` grows from the top left, `top` from the bottom center, `right-*` from the left, `left-*` from the right), and nothing starts from `scale(0)`. `visibility: hidden` before the first position does not flash: the script positions and sets `visibility: visible` in the same task as un-hiding, before the first frame. `applyFloatingPosition` seeds `data-placement` with the requested side before it measures, so the very first open already starts from the right side. Because moving a node detaches it and drops the running transition, `PopoverController` keeps a portaled surface in `document.body` until its exit transition finishes (immediately when there is none).
- **Tooltip** is opacity only (`--tooltip-duration`). **Hover card** is a popup with `--hover-card-enter-duration`.
- **Dialog**: the backdrop fades and the surface enters with opacity and `scale(--popup-scale-from) translateY(--popup-shift)`. `.rui-dialog[hidden]` transitions `display` so the backdrop and surface exit before it disappears.
- **Drawer**: the panel slides from its edge with `transform` over `--duration-slow` and leaves over `--duration-normal`, and the backdrop fades with it. A drag moves the panel with no transition.
- **Toast** keeps its stack mechanics: transform and height use `--duration-slow`, opacity `--duration-normal`; the removed state uses `--duration-normal` / `--duration-fast`, so it leaves faster than it arrives. Swipe is unchanged and has no transition while swiping.
- **Value changes**: the meter fill, the slider range fill and thumb, and the knob arc ease over `--duration-normal`. The slider and knob scripts set `data-dragging` while a pointer drags, which turns the transition off so the thumb never lags the pointer; keyboard and programmatic changes (and a click on the track) animate. There is no first-paint animation: the meter and slider render the stored value before the first frame, and a transition only runs on a later change. Numbers stay `tabular-nums`.
- **Small details**: checkbox check and radio dot scale in from 0.6; disclosure chevron and panel, tree and treegrid chevrons share the strong ease-out; tabs animate color only (no sliding indicator).

Deliberately not animated: list option and menu item hover or keyboard highlight (high frequency), anything during a drag, and the sheen or focus rings. Under `prefers-reduced-motion: reduce`, `accessibility.css` zeroes the durations, sets `--popup-scale-from: 1` and `--popup-shift: 0px`, and the global rule forces a 0.01ms transition and animation, so nothing moves. Windows 95 and Mac OS Classic set every popup, dialog and check duration to `0ms` (and the scale to 1) so popups appear instantly like the real OS; their toasts keep the base motion.

Dark remaps **colors only** (including `--color-overlay`). Spacing, radius, elevation, typography, and motion stay mode-independent unless a theme explicitly documents otherwise.

**Status / notification roles** (alerts, toasts, inline validation):

| Role          | Tailwind utilities                                                           | Use                                    |
| ------------- | ---------------------------------------------------------------------------- | -------------------------------------- |
| `info`        | `bg-info-container`, `text-on-info-container`, `border-info/30`, `text-info` | Neutral guidance, informational alerts |
| `success`     | `bg-success-container`, `text-on-success-container`, `text-success`          | Completed operations                   |
| `warning`     | `bg-warning-container`, `text-on-warning-container`, `text-warning`          | Recoverable risk                       |
| `error`       | `bg-error-container`, `text-on-error-container`, `text-error`                | Blocking problems                      |
| `destructive` | `bg-destructive`, `text-on-destructive` (aliases `error`)                    | Destructive actions (buttons)          |

Each family follows the same shape as `primary` / `error`: `--<role>`, `--on-<role>`, `--<role>-container`, `--on-<role>-container`, `--<role>-light`, `--<role>-dark`. Component CSS must use these roles — never palette steps (`blue-500`, `emerald-100`, …) or raw Tailwind color scales.

Filled status surfaces (alerts) use `*-container` backgrounds. Lightweight notifications (toasts) typically keep `bg-surface` with a semantic border and accent text.

### Tier 3 — system (`tokens/system.css`)

Shared structural tokens: absolute colours (`--color-black`, `--color-white`), border roles, border widths, focus ring geometry, opacity roles, muted text (`--rui-text-muted-mix`), z-index stack, control/icon sizes, and range-track fill (`--rui-track-mix`, `--rui-track-fill`). Imported by every theme; not a swappable mood pack in v1. `--size-control-sm/md/lg` alias `--space-8/10/12` (with rem fallbacks) so the compact, comfortable and wide packs change control height along with padding; the default pack sets 28/32/36px itself (scaled by `--rui-density`). `--size-icon-*` stay fixed. Set `--rui-track-color` on an ancestor to replace `--rui-track-fill` for slider and knob together. Muted text (inactive table-of-contents links, the compact pagination position, days of neighbouring months, date placeholders) mixes `--on-surface` with `transparent` by `--rui-text-muted-mix`, so it must not use `--opacity-muted`, which also styles disabled states that need no contrast; a theme raises the mix until the text reaches 4.5:1 on its `--background`, and `src/styles/muted-contrast.test.ts` checks every theme in both modes. `accessibility.css` provides a base focus outline that component styles may customize, increases boundary and focus visibility for `prefers-contrast: more`, reduces motion when requested, and maps semantic roles and focus to system colors in forced-colors mode.

## Themes

A theme is an import graph, e.g. [`src/styles/themes/default.css`](src/styles/themes/default.css):

```css
@import '../tokens/foundation.css';
@import '../tokens/spacing/default.css';
@import '../tokens/radius/default.css';
@import '../tokens/colors/rui-default.css';
@import '../tokens/presets/colors/rui-default.css';
```

Radiant UI ships only the `default` theme: Radiant Default colors, near-Zed spacing (28/32/36px controls, 14px control text), and restrained controls (radius scale 0.7, 4.2px) with flat surfaces (`radius/soft` keeps the earlier 12px scale). Optional complete themes and named compact variants live in `@ecopages/radiant-themes`. Each entry owns its typography, spacing, component shape, and component-specific treatment. The source theme layers compose behind the package's simple theme imports.

**Storybook and docs preview:** the theme preview uses the same published stylesheets applications import. The docs header palette menu and Storybook expose Radiant Default, GitHub, Cloudflare, VS Code, Vercel, Material Design, High Contrast, Windows 95, Mac OS Classic, macOS, and Zed. Docs preview injects the compiled full-theme entries at runtime; named compact variants remain separate package imports. `data-rui-*` attributes are preview markers only and are not an application API.

**Radiant Default tuning:** `--rui-primary`, `--rui-secondary`, and `--rui-neutral` generate the default theme's OKLCH scales. `--rui-neutral-tint` (default 1.3) multiplies the neutral seed's chroma. `--rui-density`, `--rui-radius-scale` (default 0.7), and `--rui-border-alpha` (default 11%) tune spacing, corner size, and semantic border strength. The docs tuner shows every input. Controls use a separate solid border role that keeps their boundaries at or above 3:1 contrast in light and dark modes. These controls are for Radiant Default; each optional theme sets its own values.

## Component stylesheet rules

1. `@reference` the theme entry or `radiant-ui.css` (for Storybook), not individual palette files.
2. Use semantic utilities / variables for anything that should respond to theme packs:
    - Geometry: spacing roles, radius roles (not `p-4`, `gap-2`, `rounded-md` for themed controls).
    - Color: semantic colors (not palette steps).
    - Depth: `--shadow-*` roles (not raw `shadow-md`).
    - Type: `--text-*` / typography utilities (not ad-hoc `text-sm` where a role exists). Native text controls use `--text-control-input` (mobile 16px / desktop `--text-control`) for iOS focus-zoom safety.
    - Motion: `--duration-*` / `--ease-*` (not raw `duration-150`).
    - State: `--opacity-disabled`, z-index roles from `system.css`.
3. Structural layout (flex, grid, `min-w-0`, positioning) may use Tailwind as needed.
4. One CSS file per component directory. Do **not** `import './<name>.css'` in view `.tsx` files — that breaks Ecopages vendor prebundles. Apps load the aggregate `@ecopages/radiant-ui/styles.css` (or a theme + styles). In Storybook, declare component CSS via `parameters: { radiant: { cssImports: ['./<name>.css'] } }` in `*.stories.tsx` (with `const meta = { ... } satisfies Meta<typeof RuiX>; export default meta`); the stamp transform injects side-effect imports. For skins and other story-scoped extras, apply the `withStylesheets([...])` decorator to the story that needs them.

5. Story-support helpers (decorators, story-only components) live in `.storybook/`, never in `src/`. `src/lib` is on the published build's include list, and these files import Storybook types from a private devDependency — shipping them would emit `dist` declarations consumers cannot resolve. Import them via the `@sb/*` alias (`@sb/with-dialog`), not a relative climb out of `src`.
6. Story-support decorators take their options as arguments — write a decorator factory (`withStylesheets([css])`) or split behaviours into separate decorators (`withDialogRegistry` on `meta`, `withDialogTrigger` per story). A decorator that takes no options is a plain constant, not a zero-argument factory. Never add a `parameters` key for a decorator to read back: `parameters.radiant` is the framework's contract and rejects it, and a boolean flag anywhere else is a sign two decorators are fused into one.

### Right to left

Layout mirrors in a right-to-left page with no extra class:

- Use logical properties and Tailwind's logical utilities: `margin-inline-start`, `inset-inline-end`, `border-inline-start`, `ms-`, `pe-`, `start-`, `end-`, `border-s`, `rounded-e-`, `text-start`. `component-logical-properties.ssr.test.ts` fails on a physical inline property or utility, or a four-value `margin`, `padding` or `inset` with different right and left values, in component CSS and in the `@ecopages/radiant-themes` sources. Centre with `inset-0 m-auto` or `inset-x-0 mx-auto`, not `left-1/2` and a translate.
- A transform or rotation along the inline axis multiplies by `--inline-sign`, set on the element that moves: `1`, and `-1` under `:dir(rtl)` (carousel track, mobile sidebar, tree and treegrid carets). Set both values on that element, so a nested `dir="ltr"` does not inherit `-1`. `:dir()` follows the `dir` attribute, not a `direction` set in CSS.
- Mirror directional icons only: an SVG chevron or arrow for previous and next takes `rui-icon--directional` (`RuiIconChevronLeft` and `RuiIconChevronRight` do), or `scale: -1 1` under `:dir(rtl)`. The `‹` and `›` text glyphs mirror on their own (Unicode bidi mirroring). Other icons keep their orientation.
- Pointer geometry and swipe edges read the computed direction in the script (`isRtl`).

### Forbidden

- Importing theme CSS inside component CSS.
- Hardcoded themed geometry (`rounded-md`, `px-4`, `py-2`, `gap-2`) on controls and containers.
- Private one-off CSS variables that copy a theme role with no public override story.
- Targeting palette tokens from component CSS.
- Declaring a public `--rui-*` default on a BEM descendant (that resets inheritance from the host / surface root).

### Preferred patterns

```css
@reference '../../../styles/radiant-ui.css';

@layer components {
	.rui-example {
		border-radius: var(--radius-control);
		padding-inline: var(--space-control-x);
		padding-block: var(--space-control-y);
		gap: var(--space-inline);
		box-shadow: var(--shadow-control);
		transition-duration: var(--duration-normal);
	}
}
```

Use `@apply` with theme-mapped utilities when they exist (`rounded-control`, `bg-primary`, …) for **structure**. Themable values that are public knobs use `var(--rui-…)` instead of `@apply bg-primary`.

## Component custom properties

A component may expose a **small** `--rui-<name>-*` set so consumers restyle an instance in CSS without a JS theme object. Defaults live in the stylesheet; omitted overrides keep the catalog look.

### Where to declare defaults

Declare public defaults on the **subtree root that owns the chrome**, never on an inner grain:

| Tree                                                                    | Default on                                                              | Override on                                 |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------- |
| Chrome stays inside the host (`rui-switch`, `rui-dialog`, `rui-slider`) | the custom-element tag                                                  | that tag (or a more specific host selector) |
| Portaled surface (`rui-popover`, hover-card panel)                      | the portaled surface class (`.rui-popover`, `.rui-hover-card__content`) | that surface class                          |
| Presentational helper with no CE (`RuiAvatar`)                          | the root BEM class (`.rui-avatar`)                                      | that class                                  |

Size variants should **set** the same variable on that root (`--rui-avatar-size`), not restyle width/height directly.

Do not declare the same public property on a descendant: that assignment wins over an inherited host override.

A portaled surface leaves its ancestors, so `PortalController` carries their `dark` class, `data-theme` attribute, inline `--rui-*` custom properties, resolved `color-scheme` (inline, when the container resolves another one) and resolved direction (when an ancestor sets `dir`) onto it while it is portaled; other ancestor stylesheet rules do not travel, which is why a portaled surface's defaults and overrides live on the surface class.

`:root` remaps of `--rui-*` knobs do **not** win when the host/surface also assigns the property. Tell consumers to override on the host or surface. Global mood still goes through theme roles (`--primary`, `--space-inset`).

### What to expose

Typical public set is **5–12** knobs: surface, border, radius, padding or gap, and one or two widget sizes. Alias theme roles; do not invent a parallel palette.

```css
rui-dialog {
	--rui-dialog-max-width: 28rem;
	--rui-dialog-padding: var(--space-inset);
	--rui-dialog-radius: var(--radius-container);
	--rui-dialog-surface: var(--background);
	--rui-dialog-shadow: var(--shadow-modal);
}
```

Do **not** add knobs for every descendant property, for focus rings (use `--focus-ring`), or for disabled opacity (use `--opacity-disabled`). Native controls (button, input, badge) should keep consuming semantic roles; do not explode per-state color variables.

Shared family tokens (`--rui-track-color`, `--rui-menu-item-hover`) live once and are inherited. Prefix everything `--rui-`. Unprefixed names (`--width`, `--y`) are not allowed.

### Public vs runtime

| Kind               | Document                                         | Example                                   |
| ------------------ | ------------------------------------------------ | ----------------------------------------- |
| Public theming     | `@cssprop` on the CE + MDX Theming               | `--rui-slider-thumb-size`                 |
| Host-written state | Light-DOM contract “host writes”, not `@cssprop` | `--rui-slider-fill-size`, `--rui-toast-y` |
| Family             | `DESIGN.md` + each consumer `@cssprop`           | `--rui-track-color`                       |

JS may write a public knob when a **prop** owns that value (`gap` on `rui-toaster`). Document that the attribute wins over CSS. Do not write a constant from JS onto a public knob if CSS should remain the override path.

### Documenting

`@cssprop` lists only public theming knobs and their defaults. MDX Theming names the override target (host tag or surface class) and says theme-role remaps are for global mood.

## Adding a token

1. Decide tier: pack (Tier 1), semantic role (Tier 2), or system (Tier 3).
2. Add or extend the pack file. Color scales → `:root`. Expose via `@theme` only when Tailwind utilities are required (spacing/radius bridges, semantic roles).
3. For new **color** roles: add preset remaps + the `@theme inline` bridge in `semantic.css`, then run `generate:exports`.
4. Document the role in this file if it is part of the public contract.

## Adding an optional theme

1. Add the theme entry, token roles, and any component-specific styles under `packages/radiant-themes/src/`.
2. Compose compact variants from the same theme-owned tokens and component styles.
3. Add the theme and variant exports in `packages/radiant-themes/package.json` and verify the compiled package output.

Radiant UI owns only `src/styles/themes/default.css`. Optional visual systems belong to `@ecopages/radiant-themes` so the core package keeps one crafted default while the companion package can grow independently.

## Storybook

- Global styles: `src/styles/tailwind.css` → `radiant-ui.css` → `themes/default.css`.
- The Theme toolbar applies a complete optional theme, and the Mode toolbar toggles `.dark` on a root element.

## Related docs

- [`README.md`](./README.md) — develop and build scripts
- [`AGENTS.md`](./AGENTS.md) — agent working rules
- [`src/components/ui/README.md`](./src/components/ui/README.md) — component authoring architecture
