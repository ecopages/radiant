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
import { CONTACT_EMAIL, RADIANT_GITHUB } from './lib/docs/site-meta';

const APPLE_TOUCH_ICON = '/favicon/apple-touch-icon.png';

/**
 * The docs site: its identity, sections and features.
 *
 * @remarks
 * It loads no build tooling, so the Html, the Pages and the route files import it. `colorScheme.storageKey` stays
 * `theme`, the key the site saved the colour scheme under before the kit, so a visitor's choice carries over.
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
		appleTouchIcon: APPLE_TOUCH_ICON,
		manifest: '/favicon/site.webmanifest',
		image: '/assets/images/default-og.png',
		organization: {
			name: 'Radiant',
			url: '/',
			logo: APPLE_TOUCH_ICON,
			email: CONTACT_EMAIL,
			sameAs: [RADIANT_GITHUB],
		},
		trust: { about: '/about', contact: '/contact', privacy: '/privacy' },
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
	colorScheme: { storageKey: 'theme' },
});
