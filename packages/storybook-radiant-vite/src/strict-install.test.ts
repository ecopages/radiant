import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import {
	installPacked,
	link,
	linkPackages,
	readManifest,
	requiredPeers,
	runNode,
	withTemporaryDirectory,
} from '../../../scripts/strict-install';

const frameworkRoot = fileURLToPath(new URL('..', import.meta.url));
const pluginRoot = path.join(frameworkRoot, '../vite-plugin-radiant');
const pluginName = '@ecopages/vite-plugin-radiant';

/**
 * Runs `use` in a project whose direct dependencies are the packed framework and its peers, with the plugin installed
 * for the framework alone, the way a strict `node_modules` layout does it.
 */
async function inStrictInstall<T>(use: (project: string) => Promise<T>): Promise<T> {
	return withTemporaryDirectory(async (root) => {
		const pluginStore = path.join(root, 'plugin-store/node_modules');
		const frameworkStore = path.join(root, 'framework-store/node_modules');
		const project = path.join(root, 'project');
		const nodeModules = path.join(project, 'node_modules');
		const framework = await readManifest(frameworkRoot);
		const plugin = await readManifest(pluginRoot);
		const frameworkDependencies = Object.keys(framework.dependencies ?? {});
		const peers = [...requiredPeers(framework), 'vite'];

		const installedPlugin = await installPacked(pluginStore, pluginRoot);
		await linkPackages(pluginStore, pluginRoot, Object.keys(plugin.dependencies ?? {}));
		await linkPackages(pluginStore, frameworkRoot, [
			...peers,
			...frameworkDependencies.filter((name) => name in (plugin.peerDependencies ?? {})),
		]);

		const installedFramework = await installPacked(frameworkStore, frameworkRoot);
		await link(frameworkStore, pluginName, installedPlugin);
		await linkPackages(frameworkStore, frameworkRoot, [
			...frameworkDependencies.filter((name) => name !== pluginName),
			...peers,
		]);

		await link(nodeModules, framework.name, installedFramework);
		await linkPackages(nodeModules, frameworkRoot, peers);

		return use(project);
	});
}

describe('the packed framework in a strict install', { timeout: 60_000 }, () => {
	test('server-renders an ssr-hydrate story without a direct dependency on the plugin', async () => {
		const output = await inStrictInstall(async (project) => {
			const components = path.join(project, 'src/components');
			await mkdir(components, { recursive: true });
			await writeFile(path.join(project, 'package.json'), '{ "type": "module" }');
			await writeFile(
				path.join(components, 'strict-card.script.tsx'),
				`
					import { RadiantElement } from '@ecopages/radiant';
					import { customElement } from '@ecopages/radiant/decorators/custom-element';
					import { prop } from '@ecopages/radiant/decorators/prop';

					@customElement('strict-card')
					export class StrictCard extends RadiantElement {
						@prop({ type: String }) label = '';

						override render() {
							return <p>{this.label}</p>;
						}
					}
				`,
			);

			return runNode(project, [
				'--input-type=module',
				'--eval',
				`
					import { once } from 'node:events';
					import { createServer as createHttpServer } from 'node:http';
					import { createServer } from 'vite';
					import { viteFinal } from '@ecopages/storybook-radiant-vite/preset';

					let pluginResolves = true;
					try {
						import.meta.resolve('${pluginName}');
					} catch {
						pluginResolves = false;
					}

					const config = await viteFinal(
						{
							appType: 'custom',
							configFile: false,
							logLevel: 'silent',
							optimizeDeps: { noDiscovery: true },
							server: { middlewareMode: true, watch: null, ws: false },
						},
						{ presets: { apply: async () => ({}) } },
					);
					const server = await createServer(config);
					const http = createHttpServer(server.middlewares).listen(0, '127.0.0.1');
					await once(http, 'listening');
					const response = await fetch('http://127.0.0.1:' + http.address().port + '/__radiant_ssr', {
						method: 'POST',
						body: JSON.stringify({
							ssrModule: '/src/components/strict-card.script.tsx',
							ssrExport: 'StrictCard',
							args: { label: 'Rendered on the server' },
							mode: 'hydrate',
						}),
					});
					const body = await response.json();
					http.closeAllConnections();
					http.close();
					await server.close();
					process.stdout.write(JSON.stringify({ ...body, pluginResolves }));
				`,
			]);
		});

		const { error, markup, pluginResolves } = JSON.parse(output) as {
			error?: string;
			markup?: string;
			pluginResolves: boolean;
		};
		expect(pluginResolves).toBe(false);
		expect(error).toBeUndefined();
		expect(markup).toMatch(/<strict-card[^>]*>.*Rendered on the server.*<\/strict-card>/s);
	});
});
