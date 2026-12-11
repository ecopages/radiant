import { eco } from '@ecopages/core';
import { HttpError } from '@ecopages/core/errors';
import { readContentEntrySource } from '@ecopages/content-processor';
import { withContentMdxPlugins } from '@ecopages/content-processor/mdx';
import { extractDoc } from '@ecopages/docs-kit/extract';
import remarkGfm from 'remark-gfm';
import { entries } from 'ecopages:content/sections';
import { docs } from '@/docs.config';
import { SECTION_PAGES_COLLECTION } from '@/lib/docs/section-pages';

/**
 * The content plugins the kit compiles and extracts docs pages with, frontmatter and GFM.
 *
 * @remarks
 * `markdownTwinFile()` serves the docs collection only, so the landing pages' twins extract with the same list here.
 */
const { remarkPlugins } = withContentMdxPlugins({ remarkPlugins: [remarkGfm] });

/** The Markdown twin of each section landing page, `/docs/<section>.md`. */
export default eco.file({
	paths: async () => entries.map((entry) => ({ params: { section: entry.slug } })),
	content: async ({ params, appConfig }) => {
		const entry = entries.find((candidate) => candidate.slug === params.section);
		if (!entry) throw HttpError.NotFound(`No section page has the Markdown twin "${String(params.section)}".`);
		const { filePath, source } = await readContentEntrySource(appConfig, SECTION_PAGES_COLLECTION, entry.slug);
		const extracted = await extractDoc({ entry, source, filePath, remarkPlugins, components: docs.components });
		return extracted.markdown;
	},
});
