import { docsLayout } from '@ecopages/docs-kit/layouts';
import { docs } from '@/docs.config';
import { blockCrumbs, blockNav } from '@/lib/block-nav';
import { siteLayout } from './site-layout';

/** The docs layout for `/blocks`, with its own sidebar and a search over the blocks. */
export const blocksLayout = docsLayout(docs, {
	...siteLayout,
	nav: blockNav,
	sidebarId: 'blocks-sidebar',
	crumbs: blockCrumbs,
	searchIndex: '/blocks/search-index.json',
});
