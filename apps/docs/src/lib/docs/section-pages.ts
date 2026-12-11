import { DOCS_ROOT } from '@ecopages/docs-kit/config';

/**
 * The content collection of the section landing pages, `content/sections/<section>.mdx`, served at
 * `/docs/<section>`.
 *
 * @remarks
 * Its own collection because the kit serves a docs page only at `/docs/<section>/<page>` and lists every docs entry
 * in the sidebar, while a landing page stays out of the sidebar and the previous and next links.
 */
export const SECTION_PAGES_COLLECTION = 'sections';

/** The Site Path of a section landing page. */
export function sectionPagePath(entry: { slug: string }): string {
	return `${DOCS_ROOT}/${entry.slug}`;
}

/** The Site Path of a section landing page's Markdown twin, beside the docs pages' twins. */
export function sectionTwinPath(entry: { slug: string }): string {
	return `${DOCS_ROOT}/${entry.slug}.md`;
}
