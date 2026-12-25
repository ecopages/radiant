import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const componentDirectory = dirname(fileURLToPath(import.meta.url));
const stylesDirectory = join(componentDirectory, '..', '..', 'styles');

type StyleDependencyManifest = {
	components: Record<string, { direct: string[]; styles: string[] }>;
	views: Record<string, { direct: string[]; styles: string[] }>;
};

const manifest = JSON.parse(
	readFileSync(join(stylesDirectory, 'style-dependencies.json'), 'utf8'),
) as StyleDependencyManifest;

describe('component stylesheet dependencies', () => {
	it.each([
		['tag-group', 'its view imports from a sibling module', ['primitives']],
		['attachment-list', 'its element draws through a shared host', ['attachment', 'button', 'primitives']],
		['file-upload', 'its element draws through a shared host', ['attachment']],
		['toast', 'its element draws', ['button', 'primitives']],
		['sidebar', 'the element of its trigger draws', ['button']],
		['context-menu', 'its view composes', ['menu-button', 'separator']],
		['card', 'its view composes', ['headline']],
		['conversation', 'nothing but itself draws', []],
	])('lists for %s what %s', (name, _, direct) => {
		expect(manifest.components[name].direct).toEqual(direct);
	});

	it.each(['attachment', 'attachment-list', 'file-upload'])(
		'lists for %s the styles of the buttons in a file row',
		(name) => {
			expect(manifest.components[name].styles).toEqual(
				expect.arrayContaining([
					'@ecopages/radiant-ui/button/styles.css',
					'@ecopages/radiant-ui/primitives.css',
				]),
			);
		},
	);

	it('lists for an entry without a custom element only what its own parts draw', () => {
		const { components, views } = manifest;
		const withView = readdirSync(componentDirectory).filter((name) =>
			existsSync(join(componentDirectory, name, 'view.ts')),
		);

		expect(Object.keys(views)).toEqual(withView);
		expect(components['table']?.styles).toContain('@ecopages/radiant-ui/checkbox/styles.css');
		expect(views['table']?.styles).toEqual(['@ecopages/radiant-ui/table/styles.css']);
		expect(views['pagination']?.styles).toEqual(
			expect.arrayContaining([
				'@ecopages/radiant-ui/button/styles.css',
				'@ecopages/radiant-ui/pagination/styles.css',
			]),
		);
	});

	it('keeps the stylesheet of each component free of the styles of others', () => {
		const names = Object.keys(manifest.components);
		const stylesheets = names.map((name) => join(componentDirectory, name, `${name}.css`)).filter(existsSync);

		expect(stylesheets.length).toBeGreaterThan(0);
		for (const stylesheet of stylesheets) {
			expect(readFileSync(stylesheet, 'utf8'), stylesheet).not.toMatch(/^@import /m);
		}
	});
});
