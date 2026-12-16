import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createServer, type ViteDevServer } from 'vite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { toStorySsrModuleId } from '../ssr-module-path';
import { renderStorybookSsrPayload } from '../storybook-ssr';
import { radiantSsrStoryImportsPlugin } from './ssr-story-imports';

describe('radiantSsrStoryImportsPlugin', () => {
	let root: string;
	let server: ViteDevServer;
	let storyIds: string[];

	beforeEach(async () => {
		root = await mkdtemp(path.join(tmpdir(), 'radiant-ssr-stories-'));
		storyIds = [];
		await writeFile(path.join(root, 'base.stories.ts'), `export const Base = { args: { label: 'base' } };`);
		await writeFile(
			path.join(root, 'composed.stories.ts'),
			`import { Base } from './base.stories';\nexport default {};\nexport const Composed = { ...Base, render: (args: { label: string }) => args.label };`,
		);
		server = await createServer({
			root,
			configFile: false,
			logLevel: 'silent',
			server: { middlewareMode: true, ws: false, watch: null },
			optimizeDeps: { noDiscovery: true },
			plugins: [
				radiantSsrStoryImportsPlugin(),
				{
					name: 'record-story-ids',
					transform(_code, id) {
						if (id.includes('.stories.')) {
							storyIds.push(id);
						}
					},
				},
			],
		});
	});

	afterEach(async () => {
		await server.close();
		await rm(root, { recursive: true, force: true });
	});

	it('loads each story module once, by its SSR story id, for a static render', async () => {
		const payload = await renderStorybookSsrPayload(server, {
			kind: 'jsx',
			storyModule: '/composed.stories.ts',
			storyExport: 'Composed',
			mode: 'plain',
		});

		expect(payload.markup).toBe('base');
		expect(storyIds.map((id) => path.basename(id.split('?')[0]!))).toEqual([
			'composed.stories.ts',
			'base.stories.ts',
		]);
		expect(storyIds.every((id) => id === toStorySsrModuleId(id))).toBe(true);
	});

	it('leaves browser imports of a story module alone', async () => {
		const importer = path.join(root, 'composed.stories.ts');
		const resolved = await server.environments.client.pluginContainer.resolveId('./base.stories', importer);
		expect(resolved?.id).not.toContain('radiant-ssr-story');
	});
});
