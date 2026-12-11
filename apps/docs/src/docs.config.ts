import { defineDocs } from '@ecopages/docs-kit/config';
import {
	componentsIcon,
	contextIcon,
	decoratorsIcon,
	examplesIcon,
	gettingStartedIcon,
	helpersIcon,
	jsxIcon,
	signalsIcon,
	ssrIcon,
	toolsIcon,
} from './content/section-icons';
import { RADIANT_GITHUB } from './lib/docs/site-meta';

/**
 * The docs site: its identity, sections and features.
 *
 * @remarks
 * It loads no build tooling, so the Html, the Pages and the route files import it. The section landing pages served
 * at `/docs/<section>` are a second collection, `sections`, which `eco.config.ts` registers through `withDocs()`: the
 * kit serves a docs page only at `/docs/<section>/<page>`.
 */
export const docs = defineDocs({
	site: {
		title: 'Radiant',
		description: 'Radiant is a minimalist web component library designed for simplicity and flexibility.',
		nav: [
			{ label: 'Docs', href: '/docs/getting-started/introduction' },
			{ label: 'UI', href: 'https://radiant-ui.ecopages.app' },
		],
		social: [{ label: 'GitHub repository', href: RADIANT_GITHUB, icon: 'github' }],
		favicon: { light: '/favicon/favicon-dark.svg', dark: '/favicon/favicon-light.svg' },
		appleTouchIcon: '/favicon/apple-touch-icon.png',
		manifest: '/favicon/site.webmanifest',
		image: '/assets/images/default-og.png',
	},
	sections: {
		'getting-started': { title: 'Getting Started', icon: gettingStartedIcon },
		components: { title: 'Components', icon: componentsIcon },
		tools: { title: 'Tools', icon: toolsIcon },
		decorators: { title: 'Decorators', icon: decoratorsIcon },
		jsx: { title: 'JSX', icon: jsxIcon },
		signals: { title: 'Signals', icon: signalsIcon },
		context: { title: 'Context', icon: contextIcon },
		helpers: { title: 'Helpers', icon: helpersIcon },
		examples: { title: 'Examples', icon: examplesIcon },
		ssr: { title: 'SSR', icon: ssrIcon },
	},
	features: {
		mermaid: true,
		llmsTxt: {
			title: 'Radiant Documentation',
			summary: 'Build typed custom elements, controller hosts, JSX views, and Signals with Radiant.',
			preambleFile: 'content/llms-preamble.md',
			extraSections: [
				{
					title: 'Agent Skill',
					links: [
						{ title: 'Skill index', path: '/skill.txt' },
						{ title: 'SKILL.md', path: '/skill/SKILL.md' },
					],
				},
			],
		},
		search: { groupBy: 'section', recentStorageKey: 'radiant-docs:search' },
	},
});
