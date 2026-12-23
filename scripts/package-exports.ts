import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Writes `content` to `file` only when it differs from what is there.
 *
 * @remarks
 * A dev server that links this package restarts when any of its files changes, and a rewrite with identical content
 * still changes the modification time. Skipping the write keeps `pnpm dev` from restarting a server that is
 * already running.
 */
export function writeIfChanged(file: string, content: string): void {
	if (existsSync(file) && readFileSync(file, 'utf8') === content) return;
	writeFileSync(file, content);
}

/**
 * Replaces the `exports` of a `package.json`.
 *
 * @remarks Tabs match the repo's Prettier config, so a build leaves no whitespace diff.
 */
export function writePackageExports(packageJsonPath: string, exports: Record<string, unknown>): void {
	const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8')) as Record<string, unknown>;
	packageJson.exports = exports;
	writeIfChanged(packageJsonPath, `${JSON.stringify(packageJson, null, '\t')}\n`);
}

/** The names of the folders in `directory` that have an `index.ts`, sorted. */
export function listEntryFolders(directory: string): string[] {
	return readdirSync(directory, { withFileTypes: true })
		.filter((entry) => entry.isDirectory() && existsSync(path.join(directory, entry.name, 'index.ts')))
		.map((entry) => entry.name)
		.sort();
}
