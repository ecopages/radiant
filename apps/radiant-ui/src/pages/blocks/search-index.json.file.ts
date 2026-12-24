import { collectionSearchIndexFile } from '@ecopages/docs-kit/files';
import { entries } from 'ecopages:content/blocks';
import { BLOCK_SECTIONS, BLOCKS_COLLECTION } from '@/content/blocks';
import { docs } from '@/docs.config';
import { blockPath } from '@/lib/block-nav';

export default collectionSearchIndexFile(docs, {
	name: BLOCKS_COLLECTION,
	pages: entries.map((entry) => ({
		entry,
		path: blockPath(entry),
		section: BLOCK_SECTIONS[entry.segments[0] as keyof typeof BLOCK_SECTIONS].title,
	})),
});
