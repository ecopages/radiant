import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { blockCases, blockNames } from './block-stories';

const blocksDir = new URL('../blocks/', import.meta.url);
const folders = readdirSync(blocksDir);
const manifest = JSON.parse(readFileSync(new URL('../style-dependencies.json', import.meta.url), 'utf8')) as {
	blocks: Record<string, { styles: string[] }>;
};
const theme = readFileSync(createRequire(import.meta.url).resolve('@ecopages/radiant-ui/radiant-ui.css'), 'utf8');

describe('the contract every block follows, in its source', () => {
	it('gives every block stories, so the rest of the contract is tested on it', () => {
		expect(blockNames.toSorted()).toEqual(folders.toSorted());
	});

	it.each(folders)('%s: reads theme roles only, prefixes its names, and leaves the outside to the page', (block) => {
		const css = readFileSync(new URL(`${block}/${block}.css`, blocksDir), 'utf8');
		const rootRule = css.match(new RegExp(`\\.rb-${block} \\{([^}]*)\\}`))?.[1] ?? '';

		expect(css).not.toMatch(/#[\da-f]{3,8}\b|\b(?:rgb|hsl|oklch|oklab)a?\(/i);
		expect(css).not.toMatch(/@media[^{]*width/);
		expect(css).not.toMatch(/\b(?:margin|padding|border)-(?:left|right)\b|(?:^|\s)(?:left|right):/m);
		expect(rootRule).toContain('container:');
		expect(rootRule).not.toMatch(/(?:^|\s)(?:margin|padding)/);
		for (const [, name] of css.matchAll(/\.((?!rui-)[a-z][\w-]*)/g)) {
			expect(name).toMatch(new RegExp(`^rb-${block}(?:$|__|--)`));
		}
		for (const [, name] of css.matchAll(/(?:^|[\s{;])(--rb-[\w-]+)\s*:/g)) {
			expect(name).toMatch(new RegExp(`^--rb-${block}-`));
		}
	});

	it.each(folders)(
		'%s: colors text with --link and not --primary, which some themes make too dark to read',
		(block) => {
			const css = readFileSync(new URL(`${block}/${block}.css`, blocksDir), 'utf8');
			expect(css).not.toMatch(/\s(?:color|fill): var\(--primary\)/);
		},
	);

	it.each(folders)('%s: keeps the shape of a picture that has width and height, on a page with no reset', (block) => {
		const css = readFileSync(new URL(`${block}/${block}.css`, blocksDir), 'utf8');
		for (const [rule] of css.matchAll(/\bimg \{[^}]*inline-size: 100%[^}]*\}/g)) {
			expect(rule).toContain('block-size:');
		}
	});

	it.each(folders)('%s: has stories that load its components, so they are tested as a page draws them', (block) => {
		const stories = readFileSync(new URL(`${block}/${block}.stories.tsx`, blocksDir), 'utf8');
		const needed = manifest.blocks[block].styles.filter(
			(style) => style.startsWith('@ecopages/radiant-ui/') && !style.endsWith('/primitives.css'),
		);
		expect(needed.filter((style) => !stories.includes(`import '${style}';`))).toEqual([]);
	});

	it.each(folders)('%s: reads only names the theme defines', (block) => {
		const css = readFileSync(new URL(`${block}/${block}.css`, blocksDir), 'utf8');
		const own = /^--(?:rb-|_)/;
		const names = Array.from(css.matchAll(/var\((--[\w-]+)/g), ([, name]) => name).filter(
			(name) => !own.test(name),
		);
		expect(names.filter((name) => !new RegExp(`${name}\\s*:`).test(theme))).toEqual([]);
	});

	it.each(folders)('%s: documents the custom properties it reads, and no others', (block) => {
		const css = readFileSync(new URL(`${block}/${block}.css`, blocksDir), 'utf8');
		const view = readFileSync(new URL(`${block}/${block}.tsx`, blocksDir), 'utf8');
		const used = new Set(css.match(/--rb-[\w-]+/g) ?? []);
		const documented = new Set(Array.from(view.matchAll(/@cssprop (--rb-[\w-]+)/g), ([, name]) => name));
		expect([...documented].toSorted()).toEqual([...used].toSorted());
	});
});

describe('the contract every block follows, on the server', () => {
	it.each(blockCases)('$block $name: one root, no script and no custom element', ({ block, render }) => {
		const html = renderToString(render({ id: 'own-id', class: 'own-class', 'data-own': 'yes' }));

		expect(html).toMatch(new RegExp(`^<[a-z]+[^>]*class="rb-${block}[^"]* own-class"`));
		expect(html).toMatch(/^<[^>]*id="own-id"/);
		expect(html).toMatch(/^<[^>]*data-own="yes"/);
		expect(html).not.toMatch(/<script|<[a-z]+-[a-z-]+[\s>]/);
	});
});
