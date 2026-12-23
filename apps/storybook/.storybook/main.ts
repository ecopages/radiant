import type { StorybookConfig } from '@ecopages/storybook-radiant-vite/node';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import { radiantUiAliases } from '../../../packages/radiant-ui/test/aliases.ts';

const dirname = path.dirname(fileURLToPath(import.meta.url));
const ui = '../../../packages/radiant-ui/src';

/**
 * Vite's root is the UI package, not this app: the framework addresses a story it renders on the server by its path
 * under the root.
 */
const root = path.join(dirname, '../../../packages/radiant-ui');

const config: StorybookConfig = {
	stories: [
		{ directory: ui, files: '**/*.mdx', titlePrefix: 'UI' },
		{ directory: ui, files: '**/*.stories.@(js|jsx|mjs|ts|tsx)', titlePrefix: 'UI' },
		'../../../packages/radiant-blocks/src/**/*.stories.tsx',
	],
	staticDirs: [path.join(dirname, 'public')],
	managerHead: (head) => `${head}<link rel="icon" type="image/svg+xml" href="./logo.svg" />`,
	addons: ['@storybook/addon-vitest', '@storybook/addon-a11y', '@storybook/addon-docs', 'msw-storybook-addon'],
	framework: {
		name: '@ecopages/storybook-radiant-vite',
		options: {
			globalStyleModules: ['/src/styles/tailwind.css'],
		},
	},
	async viteFinal(config) {
		config.root = root;
		config.publicDir = path.join(dirname, '../public');
		config.resolve ??= {};
		config.resolve.alias = {
			...((config.resolve.alias as Record<string, string>) ?? {}),
			...radiantUiAliases,
		};
		config.plugins = [...(config.plugins ?? []), tailwindcss()];
		return config;
	},
};

export default config;
