# Agent instructions

Coding standards for agents. Domain vocabulary: [CONTEXT.md](./CONTEXT.md) for platform work. Architecture: README beside the code you edit.

Package indexes:

- [`packages/radiant/README.md`](./packages/radiant/README.md)
- [`packages/jsx/README.md`](./packages/jsx/README.md) — JSX and SSR entrypoints
- [`packages/radiant-ui/README.md`](./packages/radiant-ui/README.md)
- [`packages/radiant-blocks/README.md`](./packages/radiant-blocks/README.md) — page sections, their contract and how to add one
- [`packages/radiant-ui/src/controllers/README.md`](./packages/radiant-ui/src/controllers/README.md) — primitives catalog (`@ecopages/radiant-ui/controllers` and `/helpers`); read before writing bespoke component logic

Catalog authoring for `@ecopages/radiant-ui` is in [`packages/radiant-ui/src/components/ui/README.md`](./packages/radiant-ui/src/components/ui/README.md). Playbooks: [`.agents/skills/radiant-ui-authoring/`](./.agents/skills/radiant-ui-authoring/SKILL.md) (implement), [`.agents/skills/radiant-ui-docs/`](./.agents/skills/radiant-ui-docs/SKILL.md) (document). Do not load CONTEXT.md for catalog-only edits.

When behavior changes, update that folder's README and any parent index that lists it. Use CONTEXT.md terms for platform concepts; use the catalog README terms for view-owned composites.

## Comments

- No inline `//` for non-obvious behavior — document on the declaration with TSDoc.
- TSDoc only when it adds info beyond the name; never restate the method/class/function.
- Use `@remarks` for rationale, edge cases, and workarounds (`@remarks`-only blocks are fine).
- Skip TSDoc on trivial or self-explanatory code.

## Formatting

- Do not hand-fix style or linter formatting; format-on-save handles it.
- Prefer template literals over string concatenation.
- No emoji; use plain text (e.g. `[check]`).

## TypeScript

- Avoid `any`; prefer `unknown`. If `any` is unavoidable, explain in `@remarks`.
- Fix linter issues; do not ignore or suppress without cause.
- Avoid TypeScript hacks and anti-patterns.

## Tracker

GitHub issues on `ecopages/radiant`, from the forms in `.github/ISSUE_TEMPLATE/` and the labels in `.github/labels.yml`. Board: GitHub Project `radiant` (number 1, owner `ecopages`), Status field: `In progress` while building, `In review` when the PR opens, `Done` when it merges. Default and release branch: `main`; open feature and fix PRs with `--base main`. GitHub closes `Closes #n` issues when the PR merges: write one `Closes #n` per issue, and use `Refs #n` when the PR does not resolve it. Feature and fix PRs that change a published package carry a changeset; after every push to `main`, the release workflow opens or refreshes a Version Packages PR into `main` that collects them, and merging it publishes. Merging into `main` needs an admin, because it is protected by a ruleset that requires a PR, an approval and the CI checks.
