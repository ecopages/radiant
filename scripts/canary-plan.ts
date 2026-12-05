import { spawnSync } from 'node:child_process';

/**
 * `<major>.<minor>.<patch>-canary-<UTC datetime>-<short commit>`, as produced by `changeset version --snapshot canary`
 * with the `snapshot.prereleaseTemplate` in `.changeset/config.json`.
 *
 * @remarks
 * The datetime leads the suffix and has a fixed width, so semver compares canaries of one release in publish order.
 */
const canaryVersionPattern = /^\d+\.\d+\.\d+-canary-\d{14}-[0-9a-f]{7}$/u;

export type PlannedRelease = {
	kind: string;
	name: string;
	version: string;
};

/**
 * What the plan check needs of a package's manifest and, when it publishes from a directory, that directory's manifest.
 */
export type PlannedPackage = {
	publishConfig?: { tag?: string; directory?: string };
	/**
	 * The version in `<publishConfig.directory>/package.json`, or `undefined` when that file is missing.
	 */
	publishedDirectoryVersion?: string;
};

/**
 * Looks up the latest published version of a package, or `undefined` when npm has never seen it.
 */
export type PublishedVersionLookup = (name: string) => Promise<string | undefined>;

/**
 * Reads the registry through `npm view`, which needs no credentials.
 *
 * @remarks
 * A 404, or an empty answer, means the package was never published. Any other failure throws, so a network error cannot
 * read as "published".
 */
export const lookupPublishedVersion: PublishedVersionLookup = async (name) => {
	const result = spawnSync('npm', ['view', name, 'version'], { encoding: 'utf8' });
	if (result.status === 0) {
		return result.stdout.trim() || undefined;
	}

	if (result.stderr.includes('E404')) {
		return undefined;
	}

	throw new Error(`npm view ${name} version failed:\n${result.stderr}`);
};

/**
 * A `publishConfig.tag` would override the `--tag canary` of the publish command, and a package that publishes from a
 * directory must have been built from the versioned manifest, or the registry would get a different version than the plan.
 */
function findPackageProblems(release: PlannedRelease, pkg: PlannedPackage | undefined): string[] {
	const problems: string[] = [];
	if (pkg?.publishConfig?.tag !== undefined) {
		problems.push(`${release.name} sets publishConfig.tag, which would override the canary tag`);
	}

	if (pkg?.publishConfig?.directory !== undefined && pkg.publishedDirectoryVersion !== release.version) {
		problems.push(
			`${release.name} publishes from ${pkg.publishConfig.directory}, which holds ${pkg.publishedDirectoryVersion ?? 'no package.json'}, not ${release.version}; build after versioning`,
		);
	}

	return problems;
}

/**
 * Lists everything that would make publishing the plan unsafe or inconsistent.
 *
 * @remarks
 * `changeset publish` publishes every package whose version is not on npm. After `changeset version --snapshot` that is
 * the canary set, but if the snapshot step were skipped it would be a stable version under the `canary` tag, so the
 * publish runs only when this check passes. It also fails closed when a package in the plan has no published version
 * (its first publish has to be a release, once its npm trusted publisher exists) and when the registry cannot be read.
 * A `fixed` group is versioned together, so a group that is in the plan must be in it whole, at one version.
 */
export async function findPlanProblems(
	releases: PlannedRelease[],
	fixedGroups: string[][],
	lookup: PublishedVersionLookup,
	packages: Record<string, PlannedPackage> = {},
): Promise<string[]> {
	if (releases.length === 0) {
		return ['nothing to publish'];
	}

	const problems: string[] = [];
	const byName = new Map(releases.map((release) => [release.name, release]));

	for (const release of releases) {
		if (release.kind !== 'publish') {
			problems.push(`${release.name} is planned as ${release.kind}, not a publish`);
		}

		if (!canaryVersionPattern.test(release.version)) {
			problems.push(`${release.name}@${release.version} is not a canary version`);
		}

		problems.push(...findPackageProblems(release, packages[release.name]));

		try {
			if ((await lookup(release.name)) === undefined) {
				problems.push(
					`${release.name} has no published version; its first publish must be a release, not a canary`,
				);
			}
		} catch (error) {
			problems.push(
				`could not check whether ${release.name} is published: ${error instanceof Error ? error.message : error}`,
			);
		}
	}

	for (const group of fixedGroups) {
		const planned = group.flatMap((name) => byName.get(name) ?? []);
		if (planned.length === 0) {
			continue;
		}

		const missing = group.filter((name) => !byName.has(name));
		if (missing.length > 0) {
			problems.push(`${missing.join(', ')} are in a fixed group with ${planned[0].name} but not in the plan`);
		}

		if (new Set(planned.map((release) => release.version)).size > 1) {
			problems.push(`${group.join(', ')} are in one fixed group but planned at different versions`);
		}
	}

	return problems;
}
