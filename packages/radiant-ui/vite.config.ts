/// <reference types="vitest/config" />
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vite';
import { createRequire } from 'node:module';
import path from 'node:path';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import radiant from '@ecopages/vite-plugin-radiant';
import tailwindcss from '@tailwindcss/vite';
import { radiantUiAliases } from './.storybook/aliases.ts';

const dirname = import.meta.dirname;
const requireFromFramework = createRequire(path.join(dirname, '../storybook-radiant-vite/package.json'));

const radiantPlugins = await radiant({ elements: true, decorators: 'babel' });

export default defineConfig({
	plugins: [tailwindcss(), ...radiantPlugins],
	optimizeDeps: {
		include: [
			'storybook/test',
			'storybook/preview-api',
			'storybook/internal/core-events',
			requireFromFramework.resolve('ts-dedent'),
		],
		exclude: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'react-dom/test-utils'],
	},
	resolve: {
		alias: radiantUiAliases,
	},
	test: {
		projects: [
			{
				extends: true,
				plugins: [
					storybookTest({
						configDir: path.join(dirname, '.storybook'),
					}),
				],
				test: {
					name: 'storybook',
					setupFiles: ['.storybook/vitest.setup.ts'],
					browser: {
						enabled: true,
						headless: true,
						provider: playwright({}),
						instances: [{ browser: 'chromium' }],
					},
				},
			},
			{
				extends: true,
				test: {
					name: 'unit',
					include: ['src/**/*.test.{ts,tsx}'],
					exclude: [
						'src/**/*.ssr.test.{ts,tsx}',
						'src/**/*.policy.test.{ts,tsx}',
						'src/**/*.media.test.{ts,tsx}',
						'src/built-package/**',
					],
					setupFiles: ['.storybook/vitest.unit.setup.ts'],
					browser: {
						enabled: true,
						headless: true,
						provider: playwright({}),
						instances: [{ browser: 'chromium' }],
					},
				},
			},
			{
				extends: true,
				test: {
					name: 'autoplay-policy',
					include: ['src/**/*.policy.test.{ts,tsx}'],
					browser: {
						enabled: true,
						headless: true,
						provider: playwright({
							launchOptions: { args: ['--autoplay-policy=document-user-activation-required'] },
						}),
						instances: [{ browser: 'chromium' }],
					},
				},
			},
			{
				extends: true,
				test: {
					name: 'media',
					include: ['src/**/*.media.test.{ts,tsx}'],
					setupFiles: ['.storybook/vitest.unit.setup.ts'],
					browser: {
						enabled: true,
						headless: true,
						provider: playwright({
							launchOptions: {
								args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
							},
						}),
						instances: [{ browser: 'chromium' }],
					},
				},
			},
			{
				extends: true,
				test: {
					name: 'built-package',
					include: ['src/built-package/**/*.test.{ts,tsx}'],
					globalSetup: ['.storybook/built-package.global-setup.ts'],
					setupFiles: ['.storybook/vitest.unit.setup.ts', '.storybook/built-package.setup.ts'],
					browser: {
						enabled: true,
						headless: true,
						provider: playwright({}),
						instances: [{ browser: 'chromium' }],
					},
				},
			},
			{
				extends: true,
				test: {
					name: 'ssr',
					include: ['src/**/*.ssr.test.{ts,tsx}', '.storybook/**/*.ssr.test.{ts,tsx}'],
					environment: 'node',
				},
			},
		],
	},
});
