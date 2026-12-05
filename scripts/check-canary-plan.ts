import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findPlanProblems, lookupPublishedVersion, type PlannedPackage, type PlannedRelease } from './canary-plan.ts';

type Manifest = { name?: string; publishConfig?: { tag?: string; directory?: string } };

function readJson<T>(file: string): T {
	return JSON.parse(readFileSync(file, 'utf8')) as T;
}

/**
 * Reads each workspace package's `publishConfig` and, for one that publishes from a directory, the version in it.
 */
function readPackages(root: string): Record<string, PlannedPackage> {
	const packages: Record<string, PlannedPackage> = {};
	for (const entry of readdirSync(join(root, 'packages'), { withFileTypes: true })) {
		const manifestFile = join(root, 'packages', entry.name, 'package.json');
		if (!entry.isDirectory() || !existsSync(manifestFile)) {
			continue;
		}

		const manifest = readJson<Manifest>(manifestFile);
		const directory = manifest.publishConfig?.directory;
		const publishedManifest = directory ? join(root, 'packages', entry.name, directory, 'package.json') : undefined;
		if (manifest.name) {
			packages[manifest.name] = {
				publishConfig: manifest.publishConfig,
				publishedDirectoryVersion:
					publishedManifest && existsSync(publishedManifest)
						? readJson<{ version?: string }>(publishedManifest).version
						: undefined,
			};
		}
	}

	return packages;
}

/**
 * Collects every problem that makes the checkout unsafe to publish under the `canary` dist-tag.
 *
 * @remarks
 * A failure to read the plan or the registry is a problem like any other, so the command refuses instead of crashing
 * with a different message.
 */
async function findProblems(root: string): Promise<{ problems: string[]; releases: PlannedRelease[] }> {
	const dir = mkdtempSync(join(tmpdir(), 'canary-plan-'));
	try {
		const file = join(dir, 'plan.json');
		try {
			execFileSync('pnpm', ['changeset', 'publish-plan', '--output', file], { cwd: root, stdio: 'inherit' });
		} catch (error) {
			return {
				problems: [`could not read the publish plan: ${error instanceof Error ? error.message : error}`],
				releases: [],
			};
		}

		const releases = readJson<{ plan: PlannedRelease[][] }>(file).plan.flat();
		const config = readJson<{ fixed?: string[][] }>(join(root, '.changeset', 'config.json'));
		return {
			problems: await findPlanProblems(releases, config.fixed ?? [], lookupPublishedVersion, readPackages(root)),
			releases,
		};
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
}

/**
 * Fails unless the versioned checkout in the current directory is safe to publish under the `canary` dist-tag.
 *
 * @remarks
 * Run from the repository root after `changeset version --snapshot canary` and a build. The checks are in
 * `canary-plan.ts`.
 */
async function main(): Promise<void> {
	const { problems, releases } = await findProblems(process.cwd());
	if (problems.length > 0) {
		throw new Error(`Refusing to publish a canary:\n- ${problems.join('\n- ')}`);
	}

	console.log(`Canary plan passed: ${releases.map((release) => `${release.name}@${release.version}`).join(', ')}`);
}

main().catch((error: unknown) => {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
});
