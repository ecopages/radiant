import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const WORKSPACE_DIRECTORIES = ['packages', 'apps', 'playground'];
const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));

/**
 * Runs the tests of the workspace packages with staged changes and of the packages that depend on them.
 *
 * @remarks
 * The pre-commit hook used to run every package's suite on every commit, which overloaded the machine and made
 * tests time out. CI still runs everything. A staged file outside the workspace directories, other than a changeset
 * or a root Markdown file, can change every package, so it runs every package's tests. Renames count both paths, and
 * tests run against the working tree, as before. The hook builds every package first, because a package's tests
 * import its dependencies from their built `dist`, which is stale until the build runs.
 *
 * Packages run one at a time, dependencies first, so a failure stops before the packages built on it run, and no two
 * scripts rebuild a shared `dist` at once (a build cleans the `dist` it writes). Each runs `test:prebuilt` when it has
 * one, else `test:all`: a `test:all` that only rebuilds workspace packages before its tests gets a `test:prebuilt`
 * without that rebuild, which `build:all` already did. An end-to-end suite that builds a site or playground still
 * rebuilds the packages it bundles.
 */
function stagedPaths() {
	const output = execFileSync('git', ['diff', '--cached', '--name-only', '--no-renames', '-z'], {
		encoding: 'utf8',
	});
	return output.split('\0').filter(Boolean);
}

function touchedDirectories(paths) {
	const directories = new Set();
	let full = false;

	for (const path of paths) {
		const [root, name] = path.split('/');
		if (WORKSPACE_DIRECTORIES.includes(root) && name !== undefined && path.split('/').length > 2) {
			directories.add(`${root}/${name}`);
		} else if (!path.startsWith('.changeset/') && !(path.endsWith('.md') && !path.includes('/'))) {
			full = true;
		}
	}

	return { directories, full };
}

/** Returns the selected workspace projects (never the root), dependencies before their dependents. */
function projectsInOrder(selection) {
	const projects = JSON.parse(
		execFileSync('pnpm', [...selection, 'list', '--depth', '-1', '--json'], { cwd: ROOT, encoding: 'utf8' }),
	).filter((project) => project.path !== ROOT);
	const manifests = new Map(
		projects.map((project) => [
			project.name,
			{ path: project.path, ...JSON.parse(readFileSync(join(project.path, 'package.json'), 'utf8')) },
		]),
	);
	const ordered = [];
	const visited = new Set();

	const visit = (name) => {
		if (visited.has(name)) {
			return;
		}
		visited.add(name);
		const { dependencies, devDependencies, peerDependencies, optionalDependencies } = manifests.get(name);
		for (const dependency of Object.keys({
			...dependencies,
			...devDependencies,
			...peerDependencies,
			...optionalDependencies,
		})) {
			if (manifests.has(dependency)) {
				visit(dependency);
			}
		}
		ordered.push(manifests.get(name));
	};

	for (const name of manifests.keys()) {
		visit(name);
	}
	return ordered;
}

function runTests(selection) {
	for (const { name, path, scripts = {} } of projectsInOrder(selection)) {
		const script = ['test:prebuilt', 'test:all'].find((candidate) => candidate in scripts);
		if (script === undefined) {
			continue;
		}
		console.log(`\n${name}: pnpm run ${script}`);
		const result = spawnSync('pnpm', ['run', script], { cwd: path, stdio: 'inherit' });
		if (result.status !== 0) {
			process.exit(result.status ?? 1);
		}
	}
}

const { directories, full } = touchedDirectories(stagedPaths());

if (full) {
	runTests(['--recursive']);
} else if (directories.size === 0) {
	console.log('No staged workspace changes: skipping package tests.');
} else {
	runTests([...directories].flatMap((directory) => ['--filter', `...{./${directory}}`]));
}
