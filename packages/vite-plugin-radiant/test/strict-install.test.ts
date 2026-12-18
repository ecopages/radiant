import { execFile } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { describe, expect, test } from 'vitest';

type Manifest = {
	dependencies: Record<string, string>;
	peerDependencies?: Record<string, string>;
	peerDependenciesMeta?: Record<string, { optional?: boolean }>;
};

const run = promisify(execFile);
const packageRoot = fileURLToPath(new URL('..', import.meta.url));

async function readManifest(directory: string): Promise<Manifest> {
	return JSON.parse(await readFile(path.join(directory, 'package.json'), 'utf8')) as Manifest;
}

async function link(nodeModules: string, name: string, target: string): Promise<void> {
	await mkdir(path.dirname(path.join(nodeModules, name)), { recursive: true });
	await symlink(target, path.join(nodeModules, name));
}

/**
 * Runs `script` in a project that installed the built package the way a strict `node_modules` layout does: the package
 * resolves its dependencies, its required peers and `optionalPeers`, and the project resolves only the package and Vite.
 *
 * @remarks
 * `NODE_PATH` is removed because pnpm's `.bin` shims set it, which hides what a strict layout cannot resolve.
 */
async function runInStrictInstall(script: string, optionalPeers: string[] = []): Promise<string> {
	const root = await mkdtemp(path.join(tmpdir(), 'radiant-strict-install-'));
	const store = path.join(root, 'store/node_modules');
	const project = path.join(root, 'project');
	const installed = path.join(store, '@ecopages/vite-plugin-radiant');
	const manifest = await readManifest(packageRoot);
	const requiredPeers = Object.keys(manifest.peerDependencies ?? {}).filter(
		(name) => !manifest.peerDependenciesMeta?.[name]?.optional,
	);

	try {
		await cp(path.join(packageRoot, 'dist'), path.join(installed, 'dist'), { recursive: true });
		await cp(path.join(packageRoot, 'package.json'), path.join(installed, 'package.json'));
		for (const name of [...Object.keys(manifest.dependencies), ...requiredPeers, ...optionalPeers]) {
			await link(store, name, path.join(packageRoot, 'node_modules', name));
		}
		await link(path.join(project, 'node_modules'), '@ecopages/vite-plugin-radiant', installed);
		await link(path.join(project, 'node_modules'), 'vite', path.join(packageRoot, 'node_modules/vite'));
		await writeFile(path.join(project, 'fixture.ts'), 'class Fixture {\n\t@bound dismiss() {}\n}\n');

		const { NODE_PATH: _nodePath, ...env } = process.env;
		const { stdout } = await run(process.execPath, ['--input-type=module', '--eval', script], {
			cwd: project,
			env,
		});
		return stdout;
	} finally {
		await rm(root, { recursive: true, force: true });
	}
}

describe('the built package in a strict install', { timeout: 60_000 }, () => {
	test('imports its main entry without nitro or any other optional peer', async () => {
		const output = await runInStrictInstall(`
			const { default: radiant } = await import('@ecopages/vite-plugin-radiant');
			process.stdout.write(typeof radiant);
		`);

		expect(output).toBe('function');
	});

	test('lowers decorators with the Babel peers @ecopages/storybook-radiant-vite depends on', async () => {
		const babelPeers = [
			'@babel/core',
			'@babel/plugin-proposal-decorators',
			'@babel/plugin-syntax-typescript',
			'@rolldown/plugin-babel',
		];
		const storybook = await readManifest(path.join(packageRoot, '../storybook-radiant-vite'));
		expect(Object.keys(storybook.dependencies)).toEqual(expect.arrayContaining(babelPeers));

		const output = await runInStrictInstall(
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
			babelPeers,
		);

		expect(output).toContain('_applyDecs');
	});
});
