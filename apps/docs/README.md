# Radiant Docs

This documentation application serves as a comprehensive guide to the functionalities and operations of @ecopages/radiant.

It encompasses valuable information detailing its usage and provides a thorough explanation of its working mechanisms.

The aim is to offer users a clear understanding of how to effectively utilize @ecopages/radiant and leverage its capabilities to their full extent.

The default Open Graph and Twitter preview is `src/public/assets/images/default-og.png`, set as `site.image` in `src/docs.config.ts`.

## Docs shell

The site is built on [`@ecopages/docs-kit`](https://www.npmjs.com/package/@ecopages/docs-kit). `src/docs.config.ts` describes it once: the title, header links, favicons, the sidebar sections in display order with their icons, and the features (Mermaid, `llms.txt`, Markdown twins, search). `eco.config.ts` wraps the app config in `withDocs()`, `src/includes/html.tsx` renders the kit's `DocsHtml`, and `src/layouts/site-layout.tsx` adds the Radiant mark, the version chip and the Home crumb to the kit's layouts. The kit provides the header, sidebar, breadcrumb, Copy for LLM, previous and next links, table of contents, colour-scheme toggle, code highlighting with Copy buttons, heading anchors, `CodeTabs` (`@ecopages/docs-kit/code-tabs`) and the search palette.

Pages live in section folders: `src/content/docs/<section>/<slug>.mdx` is served at `/docs/<section>/<slug>` by `src/pages/docs/[...slug]/index.tsx`. Pages within a section sort by frontmatter `order`, then title. A section's landing page, such as `/docs/decorators`, is the section folder's `index.mdx`; the section's title in the sidebar links to it. A page marked `badge: experimental` in its frontmatter shows the kit's experimental badge. The colour scheme is saved under `theme` (`colorScheme` in `src/docs.config.ts`), the key the site used before the kit. The Umami analytics tag is in the head, from `src/includes/html.tsx`. When a page moves, add its old path to `MOVED_DOCS_PATHS` in `src/lib/docs/moved-docs-paths.ts`; `scripts/generate-redirects.test.ts` checks that every old path lands on an existing page.

`--site-container` (`src/styles/theme.css`) is the docs width, 90rem: `src/styles/components/docs-shell.css` holds the header and the docs body (sidebar, content and table of contents) to it. `/about`, `/contact` and `/privacy` (`src/pages/about.tsx`, `contact.tsx` and `privacy.tsx`, built by `src/components/trust-page/trust-page.tsx` in the base layout) are the site's trust pages. `site.trust` in `src/docs.config.ts` links them in the footer and `site.organization` writes the `Organization` JSON-LD with the maintainer's email in every head. The privacy page says the site runs Umami analytics and keeps the colour scheme and recent searches in local storage, so change it when the tag in `src/includes/html.tsx` or what the site stores changes. `test/site-output.test.ts` checks the three pages and the JSON-LD in `dist/client` after a build.

`src/pages/500.tsx` keeps the site's own error view, with a button that copies the error; `404.tsx` is the kit's.

`pnpm --filter radiant-docs test` runs the Node and browser (Chromium) Vitest projects; `test:e2e` builds and checks the site.

## Agent-facing exports

The kit's Generated Files write `llms.txt` (`src/pages/llms.txt.file.ts`, with the preamble in `src/content/llms-preamble.md`), one Markdown twin per page at `/docs/<section>/<slug>.md` (`src/pages/docs/[...slug].md.file.ts`) and the search index (`src/pages/search-index.json.file.ts`). The section landing pages have twins at `/docs/<section>.md` from the same route, and `/404.md` (`src/pages/404.md.file.ts`) is the not-found page's twin, which `ecopages start` sends to a missing page requested as `text/markdown`. Pages with `llms: false` in frontmatter are left out of `llms.txt` and have no twin. Each page links its twin as `rel="alternate"` and Copy for LLM fetches it. `ECOPAGES_BASE_URL` is the canonical origin for configuration, generated links, and page metadata.

Server-rendered catalog views do not register their custom elements in the browser. A docs example that uses a behavior host must import its package in a client script. The [controller decorator visualizer](./src/components/controller-decorator-visualizer/README.md) shows this boundary and tests native radio exclusivity after hydration.

## Deployment

The build writes public files to `apps/docs/dist/client` and private server files to `dist/server`. Configure the Cloudflare Pages build output directory as `apps/docs/dist/client` when the repository root is the build root (or `dist/client` when this app is the build root).

Each page is written as `<path>/index.html` and served at `<path>/`. Cloudflare Pages redirects `<path>` to it, so `_redirects` needs no trailing-slash rule.

The build also writes `dist/client/_redirects` (`scripts/generate-redirects.ts`). Cloudflare Pages reads it and answers every docs URL from before the section-folder move (`src/lib/docs/moved-docs-paths.ts`) with a 301 to the page's current URL, spelled with its trailing slash.
