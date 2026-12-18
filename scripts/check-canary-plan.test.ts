import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { findPlanProblems, type PlannedRelease } from './canary-plan.ts';

const root = resolve(import.meta.dirname, '..');
const version = '0.15.3-canary-20261204221742-251dab0';
const groups = [['@ecopages/jsx', '@ecopages/signals', '@ecopages/radiant'], ['@ecopages/radiant-ui']];
const published = async () => '0.15.2';

function release(name: string, overrides: Partial<PlannedRelease> = {}): PlannedRelease {
	return { kind: 'publish', name, version, ...overrides };
}

const platform = ['@ecopages/jsx', '@ecopages/signals', '@ecopages/radiant'].map((name) => release(name));

/**
 * The environment without `GIT_*` variables, so the fixture's `git` calls never act on an outer repository when a git
 * hook runs this file.
 */
const cleanGitEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));

/**
 * `cleanGitEnv` plus a registry that refuses connections at once, so a child process never reaches npm and never retries.
 *
 * @remarks
 * `canary:check` asks the registry whether each package is published. Pointing it at a closed port makes that read fail,
 * which is the case the command must refuse, and keeps the tests independent of the network.
 */
const hermeticEnv = { ...cleanGitEnv, npm_config_registry: 'http://127.0.0.1:9', npm_config_fetch_retries: '0' };

test('a whole canary group has no problems', async () => {
	assert.deepEqual(await findPlanProblems(platform, groups, published), []);
});

test('an empty plan is refused', async () => {
	assert.deepEqual(await findPlanProblems([], groups, published), ['nothing to publish']);
});

test('a stable version is refused, so a skipped snapshot step cannot publish it under canary', async () => {
	const stable = platform.map((entry) => ({ ...entry, version: '0.15.3' }));
	const problems = await findPlanProblems(stable, groups, published);

	assert.equal(problems.length, 3);
	assert.match(problems[0], /@ecopages\/jsx@0\.15\.3 is not a canary version/);
});

test('a group that is only partly in the plan, or at two versions, is refused', async () => {
	const partial = platform.slice(0, 2);
	assert.deepEqual(await findPlanProblems(partial, groups, published), [
		'@ecopages/radiant are in a fixed group with @ecopages/jsx but not in the plan',
	]);

	const split = [
		...platform.slice(0, 2),
		release('@ecopages/radiant', { version: '0.15.3-canary-20261204221800-abcdef0' }),
	];
	assert.match((await findPlanProblems(split, groups, published))[0], /planned at different versions/);
});

test('a package with no published version is refused, so its first publish is a release', async () => {
	const lookup = async (name: string) => (name === '@ecopages/radiant-ui' ? undefined : '0.8.2');

	assert.deepEqual(await findPlanProblems([release('@ecopages/radiant-ui')], groups, lookup), [
		'@ecopages/radiant-ui has no published version; its first publish must be a release, not a canary',
	]);
});

test('a publishConfig.tag is refused, since it would override the canary tag', async () => {
	const problems = await findPlanProblems([release('@ecopages/radiant-ui')], groups, published, {
		'@ecopages/radiant-ui': { publishConfig: { tag: 'latest' } },
	});

	assert.deepEqual(problems, ['@ecopages/radiant-ui sets publishConfig.tag, which would override the canary tag']);
});

test('a package that publishes from a directory must have been built at the planned version', async () => {
	const stale = { publishConfig: { directory: 'dist' }, publishedDirectoryVersion: '0.15.2' };
	const missing = { publishConfig: { directory: 'dist' } };
	const current = { publishConfig: { directory: 'dist' }, publishedDirectoryVersion: version };

	assert.match(
		(await findPlanProblems([release('@ecopages/jsx')], groups, published, { '@ecopages/jsx': stale }))[0],
		/publishes from dist, which holds 0\.15\.2, not 0\.15\.3-canary/,
	);
	assert.match(
		(await findPlanProblems([release('@ecopages/jsx')], groups, published, { '@ecopages/jsx': missing }))[0],
		/which holds no package\.json/,
	);
	assert.deepEqual(
		(await findPlanProblems(platform, groups, published, { '@ecopages/jsx': current })).filter((problem) =>
			problem.includes('dist'),
		),
		[],
	);
});

test('an empty answer from npm reads as unpublished', async () => {
	const lookup = async () => undefined;

	assert.match(
		(await findPlanProblems([release('@ecopages/radiant-ui')], groups, lookup))[0],
		/has no published version/,
	);
});

test('an unreadable registry fails the check closed', async () => {
	const lookup = async () => {
		throw new Error('network down');
	};

	assert.deepEqual(await findPlanProblems([release('@ecopages/radiant-ui')], groups, lookup), [
		'could not check whether @ecopages/radiant-ui is published: network down',
	]);
});

/**
 * Builds a workspace shaped like this repository's in a git repository and runs the repository's Changesets CLI in it.
 */
function snapshotWorkspace(changesets: Record<string, string>) {
	const dir = mkdtempSync(join(tmpdir(), 'canary-snapshot-'));
	const write = (file: string, content: unknown) => {
		mkdirSync(dirname(join(dir, file)), { recursive: true });
		writeFileSync(join(dir, file), typeof content === 'string' ? content : `${JSON.stringify(content, null, 2)}\n`);
	};

	write('package.json', { name: 'root', private: true });
	write('pnpm-workspace.yaml', 'packages:\n  - packages/*\n');
	write('.changeset/config.json', {
		changelog: false,
		commit: false,
		fixed: [['@fixture/a', '@fixture/b']],
		access: 'public',
		baseBranch: 'main',
		updateInternalDependencies: 'patch',
		snapshot: { useCalculatedVersion: true, prereleaseTemplate: '{tag}-{datetime}-{commit-short}' },
	});
	write('packages/a/package.json', { name: '@fixture/a', version: '0.15.2' });
	write('packages/b/package.json', {
		name: '@fixture/b',
		version: '0.15.2',
		peerDependencies: { '@fixture/a': '>=0.15.2' },
	});
	write('packages/c/package.json', {
		name: '@fixture/c',
		version: '0.8.2',
		peerDependencies: { '@fixture/a': '>=0.15.2' },
	});
	for (const [name, body] of Object.entries(changesets)) {
		write(`.changeset/${name}.md`, body);
	}

	symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'));

	const git = (...args: string[]) =>
		execFileSync(
			'git',
			['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args],
			{
				cwd: dir,
				encoding: 'utf8',
				env: cleanGitEnv,
			},
		);
	git('init', '-q');
	git('add', '.');
	git('commit', '-q', '-m', 'fixture');

	return {
		dir,
		commit: git('rev-parse', '--short=7', 'HEAD').trim(),
		changeset: (...args: string[]) =>
			execFileSync('node', [join(root, 'node_modules/@changesets/cli/bin.js'), ...args], {
				cwd: dir,
				encoding: 'utf8',
				env: hermeticEnv,
				stdio: ['ignore', 'pipe', 'pipe'],
			}),
		run: (command: string, args: string[]) =>
			execFileSync(command, args, {
				cwd: dir,
				encoding: 'utf8',
				env: hermeticEnv,
				stdio: ['ignore', 'pipe', 'pipe'],
			}),
		manifest: (pkg: string) => JSON.parse(readFileSync(join(dir, 'packages', pkg, 'package.json'), 'utf8')),
	};
}

test('changeset version --snapshot canary moves a fixed group to one calculated canary version and leaves other packages alone', (t) => {
	const { dir, changeset, commit, manifest } = snapshotWorkspace({
		pending: '---\n"@fixture/a": patch\n---\n\nA change.\n',
	});
	t.after(() => rmSync(dir, { recursive: true, force: true }));

	changeset('version', '--snapshot', 'canary');

	assert.match(manifest('a').version, new RegExp(`^0\\.15\\.3-canary-\\d{14}-${commit}$`, 'u'));
	assert.equal(manifest('b').version, manifest('a').version);
	assert.equal(manifest('c').version, '0.8.2');
});

test('changeset version --snapshot exits non-zero with no pending changeset', (t) => {
	const { dir, changeset, manifest } = snapshotWorkspace({});
	t.after(() => rmSync(dir, { recursive: true, force: true }));

	assert.throws(
		() => changeset('version', '--snapshot', 'canary'),
		(error: { stderr?: string; stdout?: string }) =>
			/No unreleased changesets found/.test(`${error.stdout}${error.stderr}`),
	);
	assert.equal(manifest('a').version, '0.15.2');
});

test('an empty changeset versions nothing', (t) => {
	const { dir, changeset, manifest } = snapshotWorkspace({ empty: '---\n---\n' });
	t.after(() => rmSync(dir, { recursive: true, force: true }));

	changeset('version', '--snapshot', 'canary');

	assert.equal(manifest('a').version, '0.15.2');
});

test('the canary:check command fails, and says why, when the checkout was not versioned as a canary', (t) => {
	const { dir, run } = snapshotWorkspace({ pending: '---\n"@fixture/a": patch\n---\n\nA change.\n' });
	t.after(() => rmSync(dir, { recursive: true, force: true }));

	assert.throws(
		() => run('node', ['--import', 'tsx', join(root, 'scripts/check-canary-plan.ts')]),
		(error: { status?: number; stderr?: string }) =>
			error.status === 1 && /Refusing to publish a canary/.test(error.stderr ?? ''),
	);
});

test('the canary:check command refuses when the registry cannot be read, even for a versioned checkout', (t) => {
	const { dir, changeset, run } = snapshotWorkspace({ pending: '---\n"@fixture/a": patch\n---\n\nA change.\n' });
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	changeset('version', '--snapshot', 'canary');

	assert.throws(
		() => run('node', ['--import', 'tsx', join(root, 'scripts/check-canary-plan.ts')]),
		(error: { status?: number; stderr?: string }) =>
			error.status === 1 &&
			/Refusing to publish a canary/.test(error.stderr ?? '') &&
			/could not check whether @fixture\/a is published/.test(error.stderr ?? ''),
	);
});

test('the snapshot config produces the canary version format', () => {
	const config = JSON.parse(readFileSync(join(root, '.changeset/config.json'), 'utf8')) as {
		snapshot?: { useCalculatedVersion?: boolean; prereleaseTemplate?: string };
	};

	assert.equal(config.snapshot?.useCalculatedVersion, true);
	assert.equal(config.snapshot?.prereleaseTemplate, '{tag}-{datetime}-{commit-short}');
});

/**
 * Returns the text of one top-level job in `release.yml`.
 */
function jobBlock(workflow: string, job: string): string {
	const match = new RegExp(`^    ${job}:\\n((?:(?:        .*)?\\n)+)`, 'mu').exec(workflow);
	assert.ok(match, `job ${job} is missing from release.yml`);
	return match[0];
}

test('release.yml publishes canaries only from a manual dispatch on main, behind CI, with provenance and without touching latest', () => {
	const workflow = readFileSync(join(root, '.github/workflows/release.yml'), 'utf8');
	const scripts = (
		JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { scripts: Record<string, string> }
	).scripts;

	assert.doesNotMatch(workflow, /^\s+pull_request/mu, 'a pull request must never reach a publish job');
	assert.equal(
		scripts['canary:version'],
		'changeset version --snapshot canary && pnpm install --lockfile-only --no-frozen-lockfile',
		'the snapshot rewrites workspace:>= ranges, so the lockfile must follow or the next pnpm run fails',
	);

	const gate = jobBlock(workflow, 'canary-gate');
	assert.match(gate, /if: github\.event_name == 'workflow_dispatch' && github\.ref == 'refs\/heads\/main'/);
	assert.match(gate, /cancel-in-progress: true/);
	assert.match(gate, /--branch main/);
	assert.match(gate, /--exit-status/);
	assert.match(gate, /"\$conclusion" != "success"/);
	assert.match(gate, /timeout-minutes: \d+/);
	assert.doesNotMatch(gate, /id-token/);

	const canary = jobBlock(workflow, 'canary');
	assert.match(canary, /needs: canary-gate/);
	assert.match(canary, /if: github\.event_name == 'workflow_dispatch' && github\.ref == 'refs\/heads\/main' && /);
	assert.match(canary, /needs\.canary-gate\.outputs\.pending == 'true'/);
	assert.match(canary, /cancel-in-progress: false/);
	assert.match(canary, /timeout-minutes: \d+/);
	assert.match(canary, /id-token: write/);
	assert.match(canary, /NPM_CONFIG_PROVENANCE: true/);
	assert.match(canary, /pnpm run canary:version/);
	assert.match(canary, /pnpm run canary:check/);
	assert.match(canary, /pnpm changeset publish --tag canary --no-git-tag/);
	assert.doesNotMatch(canary, /changesets\/action|--tag latest|git push/);
});
