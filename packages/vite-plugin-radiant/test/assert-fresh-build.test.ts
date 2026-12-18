import { mkdir, utimes, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { assertFreshBuild, withTemporaryDirectory } from '../../../scripts/strict-install';

const builtAt = new Date('2026-01-02T00:00:00Z');
const beforeBuild = new Date('2026-01-01T00:00:00Z');
const afterBuild = new Date('2026-01-03T00:00:00Z');

/**
 * Runs {@link assertFreshBuild} on a package that exports `dist/index.js`, with each of `files` written at its
 * modification time.
 */
async function checkPackage(files: Record<string, Date>): Promise<void> {
	await withTemporaryDirectory(async (root) => {
		await writeFile(
			path.join(root, 'package.json'),
			JSON.stringify({ name: 'fixture', exports: { '.': { import: './dist/index.js' } } }),
		);
		await mkdir(path.join(root, 'src'));
		for (const [file, modifiedAt] of Object.entries(files)) {
			const target = path.join(root, file);
			await mkdir(path.dirname(target), { recursive: true });
			await writeFile(target, '');
			await utimes(target, modifiedAt, modifiedAt);
		}
		await assertFreshBuild(root);
	});
}

describe('assertFreshBuild', () => {
	test('accepts a build newer than its sources', async () => {
		await expect(checkPackage({ 'src/index.ts': beforeBuild, 'dist/index.js': builtAt })).resolves.toBeUndefined();
	});

	test('rejects an unbuilt package', async () => {
		await expect(checkPackage({ 'src/index.ts': beforeBuild })).rejects.toThrow(
			'fixture is not built: ./dist/index.js is missing. Run `pnpm run build:all`',
		);
	});

	test('rejects a build older than a source file', async () => {
		await expect(checkPackage({ 'src/nested/index.ts': afterBuild, 'dist/index.js': builtAt })).rejects.toThrow(
			'fixture is stale: src/nested/index.ts changed after the last build.',
		);
	});

	test('accepts a test file changed after the build', async () => {
		await expect(
			checkPackage({ 'src/index.test.ts': afterBuild, 'dist/index.js': builtAt }),
		).resolves.toBeUndefined();
	});
});
