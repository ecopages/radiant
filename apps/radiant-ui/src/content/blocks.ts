import type { ContentEntry } from '@ecopages/content-processor/types';
import type { DocsFrontmatter } from '@ecopages/docs-kit/config';

/** The name of the blocks collection, `ecopages:content/blocks`, whose pages are served under `/blocks`. */
export const BLOCKS_COLLECTION = 'blocks';

/** The Site Path of the blocks overview, which every block's page is under. */
export const BLOCKS_ROOT = '/blocks';

/** Sidebar sections of the blocks, in order. A section is a folder of `content/blocks`, and not part of the URL. */
export const BLOCK_SECTIONS = {
	page: { title: 'Page' },
	writing: { title: 'Writing' },
	lists: { title: 'Lists' },
	layout: { title: 'Layout' },
	people: { title: 'People' },
	showcase: { title: 'Showcase' },
	forms: { title: 'Forms' },
} as const satisfies Record<string, { title: string }>;

const SECTION_ORDER = Object.keys(BLOCK_SECTIONS);

/** Sorts blocks by section, then frontmatter `order`. */
export function compareBlockEntries(a: ContentEntry<DocsFrontmatter>, b: ContentEntry<DocsFrontmatter>): number {
	return (
		SECTION_ORDER.indexOf(a.segments[0]!) - SECTION_ORDER.indexOf(b.segments[0]!) || (a.order ?? 0) - (b.order ?? 0)
	);
}
