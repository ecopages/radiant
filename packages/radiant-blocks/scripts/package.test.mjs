import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const packageRoot = new URL('../', import.meta.url);
const packageJson = JSON.parse(readFileSync(new URL('package.json', packageRoot), 'utf8'));
const manifest = JSON.parse(readFileSync(new URL('dist/style-dependencies.json', packageRoot), 'utf8'));

test('every file the exports map names is in the build', () => {
	const missing = Object.values(packageJson.exports)
		.flatMap((entry) => (typeof entry === 'string' ? [entry] : Object.values(entry)))
		.filter((file) => !existsSync(new URL(file, packageRoot)));
	assert.deepEqual(missing, []);
});

test('there is no root entry, so nothing imports the whole catalog', () => {
	assert.equal('.' in packageJson.exports, false);
});

test('every stylesheet the manifest names resolves, and a block names its own last', () => {
	for (const [block, { styles }] of Object.entries(manifest.blocks)) {
		assert.equal(styles.at(-1), `@ecopages/radiant-blocks/${block}/styles.css`);
		for (const style of styles) {
			assert.ok(existsSync(new URL(import.meta.resolve(style))), `${block}: ${style}`);
		}
	}
});

test('every block loads and the hero renders in plain Node, with no server runtime installed', () => {
	const blocks = Object.keys(manifest.blocks).map((block) => `@ecopages/radiant-blocks/${block}`);
	const script = `
import assert from 'node:assert/strict';
import { renderToString } from '@ecopages/jsx/server';
for (const block of ${JSON.stringify(blocks)}) await import(block);
const { RbHero } = await import('@ecopages/radiant-blocks/hero');
const html = renderToString(RbHero({ title: 'Clay, slowly', description: 'Classes for beginners.' }));
assert.match(html, /^<section[^>]*class="rb-hero[^>]*>.*<h1[^>]*>Clay, slowly<\\/h1>.*<\\/section>$/s);
assert.equal(globalThis.customElements, undefined);
assert.equal(globalThis.document, undefined);
`;
	const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
		cwd: packageRoot,
		encoding: 'utf8',
	});
	assert.equal(result.status, 0, result.stderr || result.stdout);
});
