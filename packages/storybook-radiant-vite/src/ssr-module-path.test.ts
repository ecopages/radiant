import { matchesGlob } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { ViteDevServer } from 'vite';
import { resolveStoryArgs } from './storybook-ssr';
import { STORY_SSR_MODULE_QUERY, toStorySsrModuleId } from './ssr-module-path';

describe('toStorySsrModuleId', () => {
	it('loads a story module off the story globs', () => {
		expect(toStorySsrModuleId('/src/button.stories.tsx')).toBe(`/src/button.stories.tsx?${STORY_SSR_MODULE_QUERY}`);
	});

	it("is not matched by Storybook's default story glob", () => {
		const glob = 'src/**/*.stories.@(js|jsx|mjs|ts|tsx)';
		expect(matchesGlob('src/button.stories.tsx', glob)).toBe(true);
		expect(matchesGlob(toStorySsrModuleId('src/button.stories.tsx'), glob)).toBe(false);
	});

	it('takes the path of a browser module URL', () => {
		expect(toStorySsrModuleId('http://localhost:6006/src/button.stories.tsx')).toBe(
			`/src/button.stories.tsx?${STORY_SSR_MODULE_QUERY}`,
		);
	});

	it('marks an id once', () => {
		const id = toStorySsrModuleId('/src/button.stories.tsx');
		expect(toStorySsrModuleId(id)).toBe(id);
	});

	it('keeps a query the id already has', () => {
		expect(toStorySsrModuleId('/src/button.stories.tsx?t=1')).toBe(
			`/src/button.stories.tsx?t=1&${STORY_SSR_MODULE_QUERY}`,
		);
	});
});

describe('resolveStoryArgs', () => {
	it('loads the story module by its SSR story id', async () => {
		const ssrLoadModule = vi.fn(async () => ({ default: { args: { label: 'Hi' } } }));
		const server = { ssrLoadModule } as unknown as ViteDevServer;

		await expect(resolveStoryArgs(server, '/src/button.stories.tsx', 'Default')).resolves.toEqual({ label: 'Hi' });
		expect(ssrLoadModule).toHaveBeenCalledWith(`/src/button.stories.tsx?${STORY_SSR_MODULE_QUERY}`);
	});
});
