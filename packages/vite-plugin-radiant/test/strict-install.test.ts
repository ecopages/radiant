import { writeFile } from 'node:fs/promises';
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

const packageRoot = fileURLToPath(new URL('..', import.meta.url));
const tsc = path.join(packageRoot, 'node_modules/typescript/bin/tsc');

/**
 * Runs `use` in a project that installed the packed package the way a strict `node_modules` layout does: the package
 * resolves its dependencies, its required peers and `optionalPeers`, and the project resolves only the package, Vite
 * and the Node types.
 */
async function inStrictInstall<T>(optionalPeers: string[], use: (project: string) => Promise<T>): Promise<T> {
	return withTemporaryDirectory(async (root) => {
		const store = path.join(root, 'store/node_modules');
		const project = path.join(root, 'project');
		const nodeModules = path.join(project, 'node_modules');
		const manifest = await readManifest(packageRoot);
		const installed = await installPacked(store, packageRoot);

		await linkPackages(store, packageRoot, [
			...Object.keys(manifest.dependencies ?? {}),
			...requiredPeers(manifest),
			...optionalPeers,
		]);
		await link(nodeModules, manifest.name, installed);
		await linkPackages(nodeModules, packageRoot, ['vite', '@types/node']);

		return use(project);
	});
}

function runScript(project: string, script: string): Promise<string> {
	return runNode(project, ['--input-type=module', '--eval', script]);
}

/** Type-checks `source` as the project's only file, and rejects with the compiler's errors. */
async function typeCheck(project: string, source: string, options: { skipLibCheck: boolean }): Promise<void> {
	await writeFile(path.join(project, 'main.mts'), source);
	await writeFile(
		path.join(project, 'tsconfig.json'),
		JSON.stringify({
			compilerOptions: { ...options, module: 'nodenext', strict: true, noEmit: true, types: ['node'] },
			files: ['main.mts'],
		}),
	);
	await runNode(project, [tsc, '-p', '.']);
}

describe('the packed package in a strict install', { timeout: 60_000 }, () => {
	test('imports its main entry without nitro or any other optional peer', async () => {
		const output = await inStrictInstall([], (project) =>
			runScript(
				project,
				`
					const { default: radiant } = await import('@ecopages/vite-plugin-radiant');
					process.stdout.write(typeof radiant);
				`,
			),
		);

		expect(output).toBe('function');
	});

	test('type-checks its main entry and /nitro-config without nitro and without skipLibCheck', async () => {
		await inStrictInstall([], (project) =>
			typeCheck(
				project,
				`
					import radiant from '@ecopages/vite-plugin-radiant';
					import { defineRadiantNitroConfig } from '@ecopages/vite-plugin-radiant/nitro-config';
					export const plugins = radiant();
					export const config = defineRadiantNitroConfig();
				`,
				{ skipLibCheck: false },
			),
		);
	});

	test('keeps the Nitro config types when nitro is installed', async () => {
		await inStrictInstall(['nitro'], (project) =>
			typeCheck(
				project,
				`
					import { defineRadiantNitroConfig } from '@ecopages/vite-plugin-radiant';
					// @ts-expect-error serverDir is a path
					defineRadiantNitroConfig({ serverDir: 1 });
				`,
				{ skipLibCheck: true },
			),
		);
	});

	test('lowers decorators with the Babel peers @ecopages/storybook-radiant-vite depends on', async () => {
		const babelPeers = [
			'@babel/core',
			'@babel/plugin-proposal-decorators',
			'@babel/plugin-syntax-typescript',
			'@rolldown/plugin-babel',
		];
		const storybook = await readManifest(path.join(packageRoot, '../storybook-radiant-vite'));
		expect(Object.keys(storybook.dependencies ?? {})).toEqual(expect.arrayContaining(babelPeers));

		const output = await inStrictInstall(babelPeers, async (project) => {
			await writeFile(path.join(project, 'fixture.ts'), 'class Fixture {\n\t@bound dismiss() {}\n}\n');
			return runScript(
				project,
				`
					import { createServer } from 'vite';
					import { radiant } from '@ecopages/vite-plugin-radiant';
					const server = await createServer({
						appType: 'custom',
						configFile: false,
						logLevel: 'silent',
						plugins: [await radiant({ decorators: 'babel' })],
						server: { middlewareMode: true, watch: null, ws: false },
					});
					const result = await server.transformRequest('/fixture.ts');
					await server.close();
					process.stdout.write(result.code);
				`,
			);
		});

		expect(output).toContain('_applyDecs');
	});
});
