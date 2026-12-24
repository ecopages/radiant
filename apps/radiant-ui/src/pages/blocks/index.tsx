import { eco, toPagePath } from '@ecopages/core';
import type { JsxRenderable } from '@ecopages/jsx';
import { entries } from 'ecopages:content/blocks';
import { BlockThumbnail } from '@/components/block-docs';
import { BLOCK_SECTIONS, BLOCKS_ROOT } from '@/content/blocks';
import { blocksLayout } from '@/layouts/blocks-layout';
import { blockCrumbs, blockName, blockPath } from '@/lib/block-nav';

const url = toPagePath(BLOCKS_ROOT);

export default eco.page<{}, JsxRenderable>({
	layout: { component: blocksLayout, props: () => ({ currentPath: url }) },
	dependencies: { components: [BlockThumbnail] },
	metadata: () => ({
		title: 'Blocks | Radiant UI',
		description: 'Page sections made of Radiant UI components, complete without a script.',
		url,
		breadcrumbs: blockCrumbs(url),
	}),
	render: () => (
		<>
			<h1>Blocks</h1>
			<p class="docs-lede">
				Page sections made of Radiant UI components. Each one takes your content as props, follows your theme,
				fits the width it is given and works without a script.
			</p>
			{Object.entries(BLOCK_SECTIONS).map(([section, { title }]) => (
				<>
					<h2 id={section}>{title}</h2>
					<ul class="block-overview unstyled" role="list">
						{entries
							.filter((entry) => entry.segments[0] === section)
							.map((entry) => (
								<li class="block-overview__item">
									<BlockThumbnail block={blockName(entry)} />
									<h3 class="block-overview__title">
										<a href={blockPath(entry)}>{entry.title}</a>
									</h3>
									<p class="block-overview__text">{entry.description}</p>
								</li>
							))}
					</ul>
				</>
			))}
		</>
	),
});
