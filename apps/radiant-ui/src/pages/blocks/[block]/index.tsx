import { eco } from '@ecopages/core';
import { HttpError } from '@ecopages/core/errors';
import type { JsxRenderable } from '@ecopages/jsx';
import { entries } from 'ecopages:content/blocks';
import { getComponent, getEntryDependencies } from 'ecopages:content/blocks/server';
import { blocksLayout } from '@/layouts/blocks-layout';
import { blockCrumbs, blockName, blockPath } from '@/lib/block-nav';

type BlockPageProps = { slug: string; title: string; description: string; path: string };

const findEntry = (block: string | string[] | undefined) => entries.find((entry) => blockName(entry) === block);

export default eco.page<BlockPageProps, JsxRenderable>({
	layout: {
		component: blocksLayout,
		props: ({ params }) => {
			const entry = findEntry(params?.block);
			return entry ? { currentPath: blockPath(entry) } : {};
		},
	},
	paths: async () => entries.map((entry) => ({ params: { block: blockName(entry) } })),
	props: async ({ params }) => {
		const entry = findEntry(params.block);
		if (!entry) throw HttpError.NotFound(`Unknown block: ${String(params.block)}`);
		return { slug: entry.slug, title: entry.title, description: entry.description ?? '', path: blockPath(entry) };
	},
	metadata: ({ props }) => ({
		title: `Blocks | ${props.title}`,
		description: props.description,
		url: props.path,
		breadcrumbs: blockCrumbs(props.path),
		ogType: 'article',
	}),
	dependencies: ({ props }) => getEntryDependencies(props.slug),
	render: async ({ slug }) => {
		const Content = await getComponent(slug);
		return (await Content({})) as JsxRenderable;
	},
});
