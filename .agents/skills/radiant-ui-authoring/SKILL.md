---
name: radiant-ui-authoring
description: >-
    Authors and refactors @ecopages/radiant-ui catalog components (rui-* custom
    elements, Rui* views, light-DOM View-owned Shells, Derived Trees, Composition
    Helpers). Use when adding a catalog component, changing host behavior or
    markup, migrating slots/bindings, wiring query targets, or editing files
    under packages/radiant-ui/src/components/ui/.
---

# Radiant UI component authoring

Architecture lives in [`packages/radiant-ui/src/components/ui/README.md`](../../../packages/radiant-ui/src/components/ui/README.md). Tokens and CSS: [`DESIGN.md`](../../../packages/radiant-ui/DESIGN.md). Tiers: `src/Introduction.mdx`. Do **not** load root `CONTEXT.md` for catalog-only work.

Query dialect (scripts **and** docs): [query-targets.md](../radiant-ui-docs/references/query-targets.md). After behavior or markup is correct, document with [radiant-ui-docs](../radiant-ui-docs/SKILL.md).

## When this applies

New or changed files under `packages/radiant-ui/src/components/ui/`. Skip for platform (`packages/radiant`, JSX, SSR) — those use CONTEXT.md.

## Protocol

Work one component at a time. Copy a neighbor of the same **tier** (Native / Composite / Form / Shell), not a random file.

0. **Read the primitives catalog first** — [`src/controllers/README.md`](../../../packages/radiant-ui/src/controllers/README.md) lists every controller (`@ecopages/radiant-ui/controllers`) and pure helper (`@ecopages/radiant-ui/helpers`) with when to reach for it. Compose existing primitives before writing bespoke keyboard, drag, popup, date, mask or filter logic; add a new primitive to the catalog only when none fits.

1. **Classify** — Native (thin platform control), Composite (APG host), Form (field/form wiring), Shell (layout coordinator). Read Introduction.mdx before inventing a new category.
2. **Pick a host shape** — default **View-owned Shell** (no CE `render()`, no `Bindings` generic). Use **Derived Tree** (`render()` + optional `this.$`) only when inner DOM is generated from host state (calendar grid, toaster list, TOC, meter). Never CE `render()` + `this.slotted` for parent-owned chrome. Copy 1:1 field→DOM writes with `@bindTo`; keep `@onUpdated` for procedures.
3. **Lay out files** — see [references/files.md](references/files.md).
4. **Stamp, then query** — the view (or CE `render()` for Derived Tree) places `data-ref` / `data-*` / roles. The script queries those nodes. Never `querySelector('.rui-…')`. Prefer existing shared controllers (`MenuTreeController`, `ListboxHost`, `ListboxPopoverController` (internal, `components/ui/shared`), `PopoverController`, `DismissController`) over a one-off keyboard/popover stack.
5. **Connect** — post-sync work in `onConnected()`, not `connectedCallback` + `queueMicrotask(sync)`. Tear down in `disconnectedCallback` what `onConnected` rebuilds.
6. **Style** — one `<name>.css`; `@reference` the theme entry; semantic tokens only. Public `--rui-*` knobs: defaults on the host (or portaled surface root), never on a BEM grain ([`DESIGN.md`](../../../packages/radiant-ui/DESIGN.md)). Do not `import './<name>.css'` from the view. Storybook: `parameters.radiant.cssImports`. Themes in `@ecopages/radiant-themes` restyle `.rui-*` classes directly, so a change to a class, border or padding needs a per-theme check: [references/themes.md](references/themes.md).
7. **Stories + tests** — `*.stories.tsx` with `parameters.radiant.element`. Tests cover behavior, not BEM as a query contract. Visual asserts on classes are fine.
8. **Public surface** — `index.ts` + package export. For each catalog tag exposed through the package's typed JSX API, declare its public props on the class with `declare readonly [JSX_PROPS]?: RuiFooProps` and add its hyphenated name to `HTMLElementTagNameMap` beside the class. JSX uses that contract for the `RuiFooElement` class export and its `<rui-foo>` tag; the `RuiFoo` view has its own props. Existing `JsxCustomIntrinsicElements` augmentations remain available for compatibility. Events `rui-*`. Collection item `id` is a semantic key, not a DOM `id`.
9. **Class hosts in views** — import each custom-element class the view renders as a value from its `*.script` module and render the class in JSX (`<RuiFooElement>`); that value import registers the element. Alias the class when it conflicts with a view export. Do not add a side-effect script import.
10. **Docs** — follow radiant-ui-docs (TSDoc contract, MDX, Canvas for extra capabilities).
11. **Changeset** — if consumers of `@ecopages/radiant-ui` can observe the change.

Update the README beside the code when behavior or ownership changes.

## Invariants (do not violate)

- Authored Children stay in parent JSX. No `slot="name"` or CE `this.slotted` as the JSX API.
- Bindings (`this.$`) never patch parent-authored light DOM.
- Do not bind `hidden` in the view when the CE toggles it with `@bindTo` / `toggleAttribute`. Reflected `open`: seed SSR with `hidden={open ? undefined : true}` and still sync from the host. Internal open: omit `hidden` in the view.
- Peel view-only props; spread the rest; lock invariants after the spread (`JsxCustomElementAttributes` / `NativeInputProps` · `NativeButtonProps` for native helpers). `cx` from `@/lib/cx`. Default accessible names via `withDefaultAriaLabel`.
- Non-obvious view defaults come from a constant **exported by the script** (`CHECKBOX_DEFAULT_VALUE`, …). Do not re-declare the literal in the view.
- Cross-cutting helpers: `@/lib/...`. Same-component and sibling UI: `./` and `../` only. Story-only helpers: `packages/radiant-ui/test/` via `@sb/*`, never `src/`.
- A `@ref` or `@query` field is `T | null` (`@refAll` and `@queryAll` are `T[]`): bind it to a local and return early, with no non-null assertion ([Query fields](../../../packages/radiant-ui/src/components/ui/README.md#query-fields)).
- Hosts query `data-ref` / `data-*` / roles. Never BEM. `data-ref` values are unique inside **this** host (do not stamp a parent column as `root` when a child already uses `root`).
- `@cssclass` on the export that authors the class. `@slot` / `@csspart` off unless HTML slots / shadow parts are actually the API.
- Keep the `JSX_PROPS` class declaration and the `HTMLElementTagNameMap` entry in the custom-element script. Do not add catalog tags to `JsxCustomIntrinsicElements`.
- Use `WithoutChildren<RuiFooProps>` for Derived Tree hosts whose first render replaces children: meter, calendar, date input, TOC, toast, and toaster.

## Reuse before inventing

| Need                                                              | Use                                                                          |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Nested menus                                                      | `controllers/menu-tree-controller.ts`                                        |
| Listbox in a popup (select, combobox)                             | `ListboxPopoverController` + `ListboxHost` (both in `components/ui/shared`)  |
| Portaled overlay                                                  | `PopoverController`                                                          |
| Anything else (drag, sort, roving focus, dates, masks, filtering) | [primitives catalog](../../../packages/radiant-ui/src/controllers/README.md) |
| Field label / control protocol                                    | `shared/field-label.ts`, `@/lib/form/control-protocol`                       |
| Comma-separated list values (`string[]` / `number[]`)             | `@/lib/multi-value`                                                          |
| Numeric range / slider math                                       | `@/lib/numeric-range`                                                        |
| Generated ARIA ids                                                | `@/lib/unique-id` (`uniqueId`)                                               |

## Done when

- [ ] Host shape matches the problem (Shell vs Derived Tree).
- [ ] Script has no class selectors.
- [ ] View stamps every required target; optional chrome is omitable.
- [ ] `onConnected` / popup `hidden` / prop peel rules hold.
- [ ] CSS is atomic and token-only for themed values.
- [ ] Looked at the component in every `@ecopages/radiant-themes` theme, light and dark, if its CSS changed.
- [ ] Stories, tests, `index.ts`, package export.
- [ ] radiant-ui-docs applied if the public contract changed.
- [ ] Changeset if the published package changed.
