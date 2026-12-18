# Radiant changeset and release conventions

Repo-specific companion to [SKILL.md](../SKILL.md). Portable mechanics are in [releasing.md](releasing.md); this file covers only what is particular to this repo.

Source of truth: `.changeset/config.json`. While a line is in prerelease, `.changeset/pre.json` holds `mode` and `tag`, and versioned notes live under `.changeset/pre/`.

## Branches

| Branch      | Role                                                                                                                                                                 |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `main`      | GitHub default and production: what is published as `latest`. Feature, fix and hotfix PRs target it. `changeset add` and `status` compare against it (`baseBranch`). |
| `release/*` | Active prerelease channel only (see below).                                                                                                                          |

Versioning and publishing both happen on `main`:

1. Feature and fix PRs target `main`, with a changeset when they change a published package.
2. Every push to `main` with pending changesets opens, or refreshes, the Version Packages PR from `changeset-release/main` into `main`. An admin merges it when releasing.
3. The push of that merge finds no pending changesets, so the workflow publishes the versions not yet on npm.

`main` is protected by a ruleset that requires a PR, one approval and the CI checks, with an admin bypass, so an admin merges these PRs; the workflow's bot has no bypass and never pushes to either branch.

A `release/*` branch is only for an active prerelease channel: uncomment it in `.github/workflows/release.yml` (and optionally `ci.yml`) while `pre.json` is in `pre` mode, then comment it again when that line ships.

## Package tiers

| Tier                       | Packages                                                            | Rule                                                                                                                               |
| -------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Platform (`fixed`)         | `@ecopages/jsx`, `@ecopages/signals`, `@ecopages/radiant`           | List only those with a user-visible change. `fixed` bumps all three to the same version regardless.                                |
| Design system (`fixed`)    | `@ecopages/radiant-ui`, `@ecopages/radiant-themes`                  | List when components, tokens, themes, or public exports change. `fixed` bumps both to the same version. Not in the platform group. |
| Vite integration (`fixed`) | `@ecopages/vite-plugin-radiant`, `@ecopages/storybook-radiant-vite` | List when either public API changes. `fixed` bumps both to the same version. Not in the platform group.                            |
| Private                    | `apps/*`, `playground/*`, `@ecopages/oxlint-config`                 | Never list in changesets, never publish. Internal packages stay `"private": true` with `0.0.0` so `workspace:*` can resolve.       |

Below 1.0 a `minor` is the breaking bump. When a changeset removes or renames a published export, list each removed path with its replacement (a table works) in the changeset itself, not in the docs site, and say when a path kept its name but changed meaning.

Do not invent a `packages/core/` layout to co-version the platform trio — `fixed` already does that.

## Gate every release

```sh
pnpm run prerelease   # typecheck + build:all + test:all
```

`build:all` covers all six publishable packages, including `@ecopages/radiant-ui` and `@ecopages/storybook-radiant-vite`.

## Versioning needs a token

`.changeset/config.json` uses `@changesets/changelog-github`, so `version` fails without one:

```sh
GITHUB_TOKEN="$(gh auth token)" pnpm changeset version
```

## CI

`.github/workflows/ci.yml` runs on pull requests and on pushes to `main`, and runs `test:canary` in the Typecheck job.

`.github/workflows/release.yml` runs one job on `main` (and on a `release/*` branch while its trigger is uncommented): `pnpm run build:all`, then `changesets/action@v2` with `pnpm run version-packages` and `pnpm changeset publish`. `version-packages` runs `changeset version` then `pnpm install --lockfile-only` so workspace `>=` specifiers and `pnpm-lock.yaml` stay in sync on the Version Packages PR. With pending changesets the action opens that PR, and a PR opened with `GITHUB_TOKEN` gets its `pull_request` CI run held for approval, so the job then waits for that run and approves it. Only the `pull_request` run shows its checks on the PR; a `workflow_dispatch` run on the same commit passes the ruleset but the PR does not list it. With no pending changesets it publishes the versions not yet on npm. Publishing uses OIDC trusted publishing, and provenance is `NPM_CONFIG_PROVENANCE`.

## Canary builds

A canary is published on demand only. No push publishes one. Dispatch the release workflow on `main`:

```sh
gh workflow run release.yml --ref main
```

When the head of `main` has a pending changeset and a passing CI run, this publishes the packages those changesets version under the `canary` dist-tag, built by CI with provenance. The version is the next version the pending changesets calculate, then `-canary-`, the UTC date and time, and the short commit, for example `0.15.3-canary-20261204221742-251dab0`. The canary jobs never touch `latest`, and publish nothing from a commit with no pending changeset, such as the merge of the Version Packages PR.

The same dispatch also runs the `release` job, which does what it does on a push: with pending changesets it refreshes the Version Packages PR, which pushes a new commit to `changeset-release/main` and reruns its CI, and with none it publishes the versions not yet on npm.

Both jobs are in `release.yml`, because each package's npm trusted publisher names that file:

- `canary-gate` looks for changeset files at the dispatched commit and, if there are some, waits for the `ci.yml` run of that commit's push to `main` and fails unless it succeeded. A newer dispatch cancels it. After a CI rerun, rerun the failed jobs of the release run for that commit.
- `canary` runs `changeset version --snapshot canary` in the CI checkout only (never committed; a changeset with no packages in it versions nothing and is skipped), updates `pnpm-lock.yaml` for the `workspace:>=` ranges the snapshot rewrote (both are `canary:version`), builds with `build:all`, runs `pnpm run canary:check`, and publishes with `changeset publish --tag canary --no-git-tag`. It is queued, not cancelled, so a started publish finishes; if one fails part way, rerun the failed jobs of the newest run, which versions again and publishes the whole set.
- `canary:check` (`scripts/check-canary-plan.ts`) reads `changeset publish-plan` and fails unless every package in it is a canary version, each `fixed` group in the plan is whole and at one version, no package sets `publishConfig.tag`, every package that publishes from a directory was built at the planned version, and every package already has a published version on npm (it asks the registry with no credentials; an empty answer counts as unpublished, and it fails if it cannot read the registry or the plan). So a skipped snapshot step cannot push a stable version under `canary`, and a package's first publish is always a release. `pnpm run test:canary` covers it, a real Changesets snapshot in a temporary repository, and the workflow's safety conditions.

The `canary` job holds `id-token: write`, and that credential can publish any version of the packages under any tag, `latest` included, because npm's trusted publisher filters on the workflow file only. That `latest` moves only through the release is enforced by the scripts and by review, not by the credential, so review a pull request into `main` accordingly. Snapshots cannot be combined with pre mode, so the canary jobs fail while `pre.json` is in `pre` mode.

Only the packages in the pending changesets get a canary, and `fixed` moves the rest of their group with them. Peer ranges between Radiant packages and from other repositories (`>=0.15.2`) do not accept a prerelease, so installing a canary next to a stable package that peers on it needs an override or an exact version, and the package manager warns about the unmet peer.

### The release candidate

The canary of the last commit before the Version Packages merge is the release candidate. Dispatch it from the head of `main`: the Version Packages merge itself carries no changeset, so it cannot get one. Before merging the Version Packages PR, verify that canary, not local builds: install it in schema-engine and run its tests, and install it in the ecopages docs and playgrounds that use Radiant. Name the commit in the Version Packages PR, and merge nothing into `main` between the check and the release.

### Install a canary

```sh
pnpm add @ecopages/radiant@canary @ecopages/jsx@canary @ecopages/signals@canary
pnpm add @ecopages/radiant@0.15.3-canary-20261204221742-251dab0
```

`pnpm run canary:version` and a dry run of the plan need the same `GITHUB_TOKEN` as a normal `changeset version`; run them only in a scratch clone, since they rewrite manifests and the lockfile.

## Dist tags

`latest` is the stable default (`npm install <pkg>`). Prerelease lines use the tag in `.changeset/pre.json` (`alpha` / `beta` / `rc`). `canary` holds the build of the latest dispatched canary. Moving `latest` is the decision to ship a stable cut from `main`.

## Publish layout

`@ecopages/jsx`, `@ecopages/radiant`, and `@ecopages/signals` set `publishConfig.directory: "dist"`. `@ecopages/radiant-ui`, `@ecopages/vite-plugin-radiant`, and `@ecopages/storybook-radiant-vite` publish from the package root.

## Verify a release

```sh
npm view @ecopages/radiant dist-tags --json
npm view @ecopages/jsx dist-tags --json
npm view @ecopages/signals dist-tags --json
npm view @ecopages/radiant-ui dist-tags --json
npm view @ecopages/vite-plugin-radiant dist-tags --json
npm view @ecopages/storybook-radiant-vite dist-tags --json
```
