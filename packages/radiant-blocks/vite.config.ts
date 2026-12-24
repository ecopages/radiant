/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [tailwindcss()],
	oxc: { jsx: { runtime: 'automatic', importSource: '@ecopages/jsx' } },
	test: {
		projects: [
			{
				extends: true,
				test: {
					name: 'browser',
					include: ['src/**/*.test.{ts,tsx}'],
					exclude: ['src/**/*.ssr.test.{ts,tsx}'],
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
				test: { name: 'ssr', include: ['src/**/*.ssr.test.{ts,tsx}'], environment: 'node' },
			},
		],
	},
});
