import path from 'node:path';
import { defineConfig } from '@ecopages/core/config';
import { docsFrontmatterSchema } from '@ecopages/docs-kit/config';
import { withDocs } from '@ecopages/docs-kit/app';
import { devToolbar } from '@ecopages/dev-toolbar/config';
import { lightningCssProcessorPlugin } from '@ecopages/lightningcss-processor';
import { suffixNesting } from '@ecopages/lightningcss-processor/plugins/suffix-nesting';
import { tailwindV4Preset } from '@ecopages/lightningcss-processor/presets/tailwind-v4';
import { docs } from './src/docs.config';
import { SECTION_PAGES_COLLECTION } from './src/lib/docs/section-pages';

export default defineConfig(
	withDocs(
		docs,
		{
			rootDir: import.meta.dirname,
			baseUrl: process.env.ECOPAGES_BASE_URL ?? 'https://radiant.ecopages.app',
			sitemap: { extraUrls: ['/skill.txt'] },
			defaultMetadata: {
				title: 'Radiant | Docs',
				description: docs.site.description,
				image: docs.site.image,
				keywords: ['typescript', 'framework', 'static'],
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
			additionalWatchPaths: ['src/data'],
			devToolbar: devToolbar(),
		},
		{
			collections: {
				[SECTION_PAGES_COLLECTION]: {
					contentDir: 'content/sections',
					schema: docsFrontmatterSchema,
					entryType: '@ecopages/docs-kit/config#DocsFrontmatter',
				},
			},
		},
	),
);
