/**
 * Test support that lays packed packages out as a strict `node_modules` layout does: a package sees its own
 * dependencies and peers, and a project sees only what it depends on directly.
 */
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, rm, stat, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

export type Manifest = {
	name: string;
	exports: Record<string, string | Record<string, string>>;
	dependencies?: Record<string, string>;
	peerDependencies?: Record<string, string>;
	peerDependenciesMeta?: Record<string, { optional?: boolean }>;
};

const run = promisify(execFile);
const developmentOnlySource = /\.test(?:-d)?\.tsx?$/;

export async function readManifest(packageRoot: string): Promise<Manifest> {
	return JSON.parse(await readFile(path.join(packageRoot, 'package.json'), 'utf8')) as Manifest;
}

export function requiredPeers(manifest: Manifest): string[] {
	return Object.keys(manifest.peerDependencies ?? {}).filter(
		(name) => !manifest.peerDependenciesMeta?.[name]?.optional,
	);
}

/**
 * Rejects with the command to run when a file the package exports from `dist` is missing, or older than a source file,
 * so that a test of the built package cannot pass on a stale build.
 */
export async function assertFreshBuild(packageRoot: string): Promise<void> {
	const manifest = await readManifest(packageRoot);
	const advice = 'Run `pnpm run build:all` at the repository root, then run the tests again.';
	const outputs = Object.values(manifest.exports)
		.flatMap((entry) => (typeof entry === 'string' ? [entry] : Object.values(entry)))
		.filter((target) => target.startsWith('./dist/'));

	const builtAt = await Promise.all(
		outputs.map(async (output) => {
			const file = await stat(path.join(packageRoot, output)).catch(() => undefined);
			if (!file) {
				throw new Error(`${manifest.name} is not built: ${output} is missing. ${advice}`);
			}
			return file.mtimeMs;
		}),
	);

	const sourceRoot = path.join(packageRoot, 'src');
	const sources = (await readdir(sourceRoot, { recursive: true, withFileTypes: true })).filter(
		(entry) => entry.isFile() && !developmentOnlySource.test(entry.name),
	);
	const oldestOutput = Math.min(...builtAt);

	for (const source of sources) {
		const file = path.join(source.parentPath, source.name);
		if ((await stat(file)).mtimeMs > oldestOutput) {
			throw new Error(
				`${manifest.name} is stale: ${path.relative(packageRoot, file)} changed after the last build. ${advice}`,
			);
		}
	}
}

/** Symlinks each of `names`, as `owner` resolves it, into `nodeModules`. */
export async function linkPackages(nodeModules: string, owner: string, names: readonly string[]): Promise<void> {
	for (const name of names) {
		await link(nodeModules, name, path.join(owner, 'node_modules', name));
	}
}

export async function link(nodeModules: string, name: string, target: string): Promise<void> {
	await mkdir(path.dirname(path.join(nodeModules, name)), { recursive: true });
	await symlink(target, path.join(nodeModules, name));
}

/** Unpacks the tarball `pnpm pack` makes of a freshly built package into `nodeModules`, and returns where it is. */
export async function installPacked(nodeModules: string, packageRoot: string): Promise<string> {
	await assertFreshBuild(packageRoot);
	const { name } = await readManifest(packageRoot);
	const installed = path.join(nodeModules, name);
	const tarballs = `${installed}.tarball`;
	await mkdir(installed, { recursive: true });
	await run('pnpm', ['pack', '--pack-destination', tarballs], { cwd: packageRoot });
	const [tarball] = await readdir(tarballs);
	await run('tar', ['-xzf', path.join(tarballs, tarball!), '-C', installed, '--strip-components=1']);
	return installed;
}

/**
 * Runs Node in `cwd` and returns its standard output.
 *
 * @remarks
 * `NODE_PATH` is removed because pnpm's `.bin` shims set it, which hides what a strict layout cannot resolve.
 */
export async function runNode(cwd: string, args: readonly string[]): Promise<string> {
	const { NODE_PATH: _nodePath, ...env } = process.env;
	try {
		return (await run(process.execPath, [...args], { cwd, env })).stdout;
	} catch (error) {
		const { stdout, stderr } = error as { stdout: string; stderr: string };
		throw new Error(`${stdout}${stderr}`, { cause: error });
	}
}

export async function withTemporaryDirectory<T>(use: (directory: string) => Promise<T>): Promise<T> {
	const directory = await mkdtemp(path.join(tmpdir(), 'radiant-strict-install-'));
	try {
		return await use(directory);
	} finally {
		await rm(directory, { recursive: true, force: true });
	}
}
