import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import blocksPackage from '@ecopages/radiant-blocks/package.json' with { type: 'json' };
import { describe, expect, test } from 'vitest';
import { BLOCK_SECTIONS } from '../src/content/blocks';

const src = path.join(import.meta.dirname, '..', 'src');
const content = path.join(src, 'content/blocks');
const files = Object.keys(BLOCK_SECTIONS).flatMap((section) => readdirSync(path.join(content, section)));
const exported = Object.keys(blocksPackage.exports)
	.filter((name) => name.endsWith('/styles.css'))
	.map((name) => name.split('/')[1]!)
	.sort();

describe('block pages', () => {
	test('every exported block has a page, and every page an exported block', () => {
		const pages = files.filter((file) => file.endsWith('.mdx')).map((file) => path.basename(file, '.mdx'));
		expect(exported.length).toBeGreaterThan(0);
		expect(pages.sort()).toEqual(exported);
	});

	test('every example file is on its page, and every example a page names exists', () => {
		const examples = files.filter((file) => file.endsWith('.tsx')).map((file) => path.basename(file, '.tsx'));
		const shown = Object.keys(BLOCK_SECTIONS).flatMap((section) =>
			readdirSync(path.join(content, section))
				.filter((file) => file.endsWith('.mdx'))
				.flatMap((file) => {
					const page = readFileSync(path.join(content, section, file), 'utf8');
					return Array.from(
						page.matchAll(/<BlockExample block="([\w-]+)" example="([\w-]+)" \/>/g),
						([, block, example]) => `${block}.${example}`,
					);
				}),
		);
		expect(shown.sort()).toEqual(examples.sort());
	});

	test('every example file is registered, so its page can render it', () => {
		const examples = files.filter((file) => file.endsWith('.tsx')).map((file) => path.basename(file, '.tsx'));
		const registry = readFileSync(path.join(src, 'content/block-examples.ts'), 'utf8');
		const imported = Array.from(registry.matchAll(/from '\.\/blocks\/[\w-]+\/([\w.-]+)'/g), ([, file]) => file);
		expect(imported.sort()).toEqual(examples.sort());
	});

	test('the docs load the stylesheet of every block', () => {
		const styles = readFileSync(path.join(src, 'components/block-docs/blocks.css'), 'utf8');
		const loaded = Array.from(styles.matchAll(/radiant-blocks\/([\w-]+)\/styles\.css/g), ([, block]) => block);
		expect(loaded.sort()).toEqual(exported);
	});
});
