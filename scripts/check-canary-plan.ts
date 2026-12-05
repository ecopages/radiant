import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findPlanProblems, lookupPublishedVersion, type PlannedRelease } from './canary-plan.ts';

/**
 * Fails unless the versioned checkout in the current directory is safe to publish under the `canary` dist-tag.
 *
 * @remarks
 * Run from the repository root after `changeset version --snapshot canary`. The checks are in `canary-plan.ts`.
 */
async function main(): Promise<void> {
	const root = process.cwd();
	const dir = mkdtempSync(join(tmpdir(), 'canary-plan-'));
	try {
		const file = join(dir, 'plan.json');
		execFileSync('pnpm', ['changeset', 'publish-plan', '--output', file], { cwd: root, stdio: 'inherit' });
		const releases = (JSON.parse(readFileSync(file, 'utf8')) as { plan: PlannedRelease[][] }).plan.flat();
		const config = JSON.parse(readFileSync(join(root, '.changeset', 'config.json'), 'utf8')) as {
			fixed?: string[][];
		};
		const problems = await findPlanProblems(releases, config.fixed ?? [], lookupPublishedVersion);

		if (problems.length > 0) {
			throw new Error(`Refusing to publish a canary:\n- ${problems.join('\n- ')}`);
		}

		console.log(
			`Canary plan passed: ${releases.map((release) => `${release.name}@${release.version}`).join(', ')}`,
		);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
}

main().catch((error: unknown) => {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
});
