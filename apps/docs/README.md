# Radiant Docs

This documentation application serves as a comprehensive guide to the functionalities and operations of @ecopages/radiant.

It encompasses valuable information detailing its usage and provides a thorough explanation of its working mechanisms.

The aim is to offer users a clear understanding of how to effectively utilize @ecopages/radiant and leverage its capabilities to their full extent.

The default Open Graph and Twitter preview is `src/public/assets/images/default-og.png`, set as `site.image` in `src/docs.config.ts`.

## Docs shell

The site is built on [`@ecopages/docs-kit`](https://www.npmjs.com/package/@ecopages/docs-kit). `src/docs.config.ts` describes it once: the title, header links, favicons, the sidebar sections in display order with their icons, and the features (Mermaid, `llms.txt`, Markdown twins, search). `eco.config.ts` wraps the app config in `withDocs()`, `src/includes/html.tsx` renders the kit's `DocsHtml`, and `src/layouts/site-layout.tsx` adds the Radiant mark, the version chip and the Home crumb to the kit's layouts. The kit provides the header, sidebar, breadcrumb, Copy for LLM, previous and next links, table of contents, colour-scheme toggle, code highlighting with Copy buttons, heading anchors, `CodeTabs` (`@ecopages/docs-kit/code-tabs`) and the search palette.

Pages live in section folders: `src/content/docs/<section>/<slug>.mdx` is served at `/docs/<section>/<slug>` by `src/pages/docs/[...slug]/index.tsx`. Pages within a section sort by frontmatter `order`, then title. A section's landing page, such as `/docs/decorators`, is `src/content/sections/<section>.mdx`, a second collection served by `src/pages/docs/[section]/index.tsx` in the docs layout and left out of the sidebar (`src/lib/docs/section-pages.ts`). When a page moves, add its old path to `MOVED_DOCS_PATHS` in `src/lib/docs/moved-docs-paths.ts`; `scripts/generate-redirects.test.ts` checks that every old path lands on an existing page.

`src/pages/500.tsx` keeps the site's own error view, with a button that copies the error; `404.tsx` is the kit's.

`pnpm --filter radiant-docs test` runs the Node and browser (Chromium) Vitest projects; `test:e2e` builds and checks the site.

## Agent-facing exports

The kit's Generated Files write `llms.txt` (`src/pages/llms.txt.file.ts`, with the preamble in `src/content/llms-preamble.md`), one Markdown twin per page at `/docs/<section>/<slug>.md` (`src/pages/docs/[...slug].md.file.ts`) and the search index (`src/pages/search-index.json.file.ts`). The section landing pages have twins at `/docs/<section>.md` (`src/pages/docs/[section].md.file.ts`). Pages with `llms: false` in frontmatter are left out of `llms.txt` and have no twin. Each page links its twin as `rel="alternate"` and Copy for LLM fetches it. `ECOPAGES_BASE_URL` is the canonical origin for configuration, generated links, and page metadata.

Server-rendered catalog views do not register their custom elements in the browser. A docs example that uses a behavior host must import its package in a client script. The [controller decorator visualizer](./src/components/controller-decorator-visualizer/README.md) shows this boundary and tests native radio exclusivity after hydration.

## Deployment

The build writes public files to `apps/docs/dist/client` and private server files to `dist/server`. Configure the Cloudflare Pages build output directory as `apps/docs/dist/client` when the repository root is the build root (or `dist/client` when this app is the build root).

The build also writes `dist/client/_redirects` (`scripts/generate-redirects.ts`). Cloudflare Pages reads it and answers with a 301 every docs URL from before the section-folder move (`src/lib/docs/moved-docs-paths.ts`), and every Markdown export from before the Markdown twins, `/docs-llm/<section>/<slug>.md` and `/llms-content/<slug>.txt`, with the page's twin.
