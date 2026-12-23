import path from 'node:path';
import { defineConfig } from '@ecopages/core/config';
import { withDocs } from '@ecopages/docs-kit/app';
import { lightningCssProcessorPlugin } from '@ecopages/lightningcss-processor';
import { suffixNesting } from '@ecopages/lightningcss-processor/plugins/suffix-nesting';
import { tailwindV4Preset } from '@ecopages/lightningcss-processor/presets/tailwind-v4';
import { docsFrontmatterSchema } from '@ecopages/docs-kit/config';
import { BLOCKS_COLLECTION, compareBlockEntries } from './src/content/blocks';
import { docs } from './src/docs.config';
import { remarkUnwrapJsxText } from './src/mdx/remark-unwrap-jsx-text';

export default defineConfig(
	withDocs(
		docs,
		{
			rootDir: import.meta.dirname,
			baseUrl: process.env.ECOPAGES_BASE_URL ?? 'https://radiant-ui.ecopages.app',
			sitemap: { extraUrls: ['/skill.txt'] },
			defaultMetadata: {
				title: 'Radiant UI',
				description: docs.site.description,
				image: docs.site.image,
			},
			processors: [
				lightningCssProcessorPlugin({
					...tailwindV4Preset({
						referencePath: path.resolve(import.meta.dirname, 'src/styles/tailwind.css'),
					}),
					targets: ['chrome >= 111', 'safari >= 16.4', 'firefox >= 128'],
					plugins: [suffixNesting()],
				}),
			],
		},
		{
			mdx: { presentationRemarkPlugins: [remarkUnwrapJsxText] },
			collections: {
				[BLOCKS_COLLECTION]: {
					contentDir: 'content/blocks',
					schema: docsFrontmatterSchema,
					orderBy: compareBlockEntries,
				},
			},
		},
	),
);
