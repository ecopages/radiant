/**
 * Builds each block into `dist/blocks/<name>/` as ESM, and copies its stylesheet and the style manifest.
 *
 * The stylesheets are plain CSS, so they need no compiler.
 *
 * Run with: pnpm run build:files
 */
import { copyFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild';
import { listEntryFolders } from '../../../scripts/package-exports.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');
const BLOCKS_DIR = path.join(SRC, 'blocks');
const blocks = listEntryFolders(BLOCKS_DIR);

await esbuild.build({
	absWorkingDir: ROOT,
	bundle: true,
	chunkNames: 'chunks/[name]-[hash]',
	entryPoints: [
		...blocks.map((block) => path.join(BLOCKS_DIR, block, 'index.ts')),
		path.join(SRC, 'lib', 'arrows.ts'),
		path.join(SRC, 'lib', 'passkey.ts'),
	],
	external: ['@ecopages/*'],
	format: 'esm',
	jsx: 'automatic',
	jsxImportSource: '@ecopages/jsx',
	minify: true,
	outbase: SRC,
	outdir: DIST,
	platform: 'neutral',
	sourcemap: true,
	splitting: true,
});

for (const block of blocks) {
	const target = path.join(DIST, 'blocks', block);
	mkdirSync(target, { recursive: true });
	copyFileSync(path.join(BLOCKS_DIR, block, `${block}.css`), path.join(target, `${block}.css`));
}
copyFileSync(path.join(SRC, 'style-dependencies.json'), path.join(DIST, 'style-dependencies.json'));

console.log(`[radiant-blocks] built ${blocks.length} blocks`);
