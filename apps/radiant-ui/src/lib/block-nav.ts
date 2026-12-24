import { toPagePath } from '@ecopages/core';
import { buildDocsNav, type DocsCrumb } from '@ecopages/docs-kit/components';
import { entries } from 'ecopages:content/blocks';
import { BLOCK_SECTIONS, BLOCKS_ROOT } from '@/content/blocks';
import { HOME_CRUMB } from '@/layouts/site-layout';

type BlockEntry = (typeof entries)[number];

/** The block an entry documents, which is the last part of its page's URL. */
export function blockName(entry: BlockEntry): string {
	return entry.segments.at(-1)!;
}

/** The Site Path of a block's page: `/blocks/<name>/`, without the section. */
export function blockPath(entry: BlockEntry): string {
	return toPagePath(`${BLOCKS_ROOT}/${blockName(entry)}`);
}

export const blockNav = buildDocsNav(entries, { sections: BLOCK_SECTIONS, href: blockPath });

/** The breadcrumb trail of a blocks page: home, Blocks, and the block when the page is one. */
export function blockCrumbs(currentPath: string | undefined): DocsCrumb[] {
	const entry = entries.find((candidate) => blockPath(candidate) === currentPath);
	return [
		HOME_CRUMB,
		{ label: 'Blocks', href: toPagePath(BLOCKS_ROOT) },
		...(entry ? [{ label: entry.title, href: blockPath(entry) }] : []),
	];
}
