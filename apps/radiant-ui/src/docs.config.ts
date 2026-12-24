import { defineDocs } from '@ecopages/docs-kit/config';
import { COMPONENTS_COLLECTION, compareDocsEntries, DOCS_SECTION_CONFIG } from './content/components';
import { DOCS_COLOR_SCHEME_OPTIONS } from './lib/docs-theme-preview';
import { recipeExtractRules } from './lib/docs/recipe-extract-rules';
import { RADIANT_GITHUB } from './lib/docs/site-meta';

const APPLE_TOUCH_ICON = '/favicon/apple-touch-icon.png';

/**
 * The Radiant UI docs site: its identity, sections and features.
 *
 * @remarks
 * It loads no build tooling, so the Html, the Pages and the route files import it. The collection is `components`,
 * in `content/components`, served under `/docs`.
 */
export const docs = defineDocs({
	site: {
		title: 'Radiant UI',
		description: 'Accessible UI components for the web.',
		nav: [
			{ label: 'Docs', href: '/docs/getting-started/introduction' },
			{ label: 'Blocks', href: '/blocks' },
			{ label: 'Themes', href: '/themes' },
		],
		social: [{ label: 'GitHub repository', href: RADIANT_GITHUB, icon: 'github' }],
		favicon: { light: '/favicon/favicon-dark.svg', dark: '/favicon/favicon-light.svg' },
		appleTouchIcon: APPLE_TOUCH_ICON,
		manifest: '/favicon/site.webmanifest',
		image: '/assets/images/default-og.png',
		organization: {
			name: 'Radiant UI',
			url: '/',
			logo: APPLE_TOUCH_ICON,
			sameAs: [RADIANT_GITHUB],
		},
		trust: { about: '/about', contact: '/contact', privacy: '/privacy' },
	},
	collection: {
		name: COMPONENTS_COLLECTION,
		contentDir: 'content/components',
		orderBy: compareDocsEntries,
	},
	sections: DOCS_SECTION_CONFIG,
	features: {
		llmsTxt: {
			title: 'Radiant UI',
			summary: 'Accessible, framework-agnostic UI components built on the Radiant reactive model.',
			preambleFile: 'content/llms-preamble.md',
			extraSections: [
				{ title: 'Blocks', links: [{ title: 'Page sections', path: '/blocks' }] },
				{
					title: 'Agent Skill',
					links: [
						{ title: 'Skill index', path: '/skill.txt' },
						{ title: 'SKILL.md', path: '/skill/SKILL.md' },
					],
				},
			],
		},
		search: { groupBy: 'section', recentStorageKey: 'radiant-ui-docs:search' },
	},
	extract: { components: recipeExtractRules },
	colorScheme: DOCS_COLOR_SCHEME_OPTIONS,
});
