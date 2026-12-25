import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { readViewSource } from '../../../scripts/component-style-files';

const componentDirectory = dirname(fileURLToPath(import.meta.url));
const stylesDirectory = join(componentDirectory, '..', '..', 'styles');
const componentImportPattern = /import\s+(?!type\s)\{([^}]*)\}\s+from\s+'(\.\.\/[^']+)'/g;
const primitiveStylePattern = /rui-(?:control-toggle|popover|floating|icon)|<RuiIcon[A-Z]/;
const classStyleDependencies = [
	{ pattern: /rui-button/, component: 'button' },
	{ pattern: /rui-attachment-group|rui-file-upload__list/, component: 'attachment' },
	{ pattern: /rui-file-upload__list/, component: 'button' },
	{ pattern: /rui-file-upload__list/, component: 'primitives' },
];

type StyleDependencyManifest = {
	components: Record<string, { direct: string[]; styles: string[] }>;
	views: Record<string, { direct: string[]; styles: string[] }>;
};

function renderedComponentName(bindings: string, viewSource: string): string | undefined {
	const componentNames = bindings.match(/\bRui[A-Z]\w*/g) ?? [];
	return componentNames.find((componentName) => new RegExp(`<${componentName}(?:\\s|/|>)`).test(viewSource));
}

function componentNameFromImport(importPath: string): string {
	return importPath.slice(3).split('/')[0];
}

describe('component stylesheet dependencies', () => {
	it('keeps the dependencies of the markup a view imports from a sibling module', () => {
		const manifest = JSON.parse(
			readFileSync(join(stylesDirectory, 'style-dependencies.json'), 'utf8'),
		) as StyleDependencyManifest;

		expect(manifest.components['tag-group']?.direct).toContain('primitives');
	});

	it('lists for an entry without a custom element only what its own parts draw', () => {
		const { components, views } = JSON.parse(
			readFileSync(join(stylesDirectory, 'style-dependencies.json'), 'utf8'),
		) as StyleDependencyManifest;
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

	it.each(['attachment-list', 'file-upload'])('lists the styles of the rows that the element of %s draws', (name) => {
		const { components } = JSON.parse(
			readFileSync(join(stylesDirectory, 'style-dependencies.json'), 'utf8'),
		) as StyleDependencyManifest;

		expect(components[name]?.styles).toEqual(
			expect.arrayContaining([
				'@ecopages/radiant-ui/attachment/styles.css',
				'@ecopages/radiant-ui/button/styles.css',
				'@ecopages/radiant-ui/primitives.css',
			]),
		);
	});

	it('declares default-composition dependencies without inlining their styles', () => {
		const manifest = JSON.parse(
			readFileSync(join(stylesDirectory, 'style-dependencies.json'), 'utf8'),
		) as StyleDependencyManifest;
		const componentFolders = readdirSync(componentDirectory, { withFileTypes: true }).filter(
			(entry) => entry.isDirectory() && entry.name !== 'shared',
		);
		const componentNames = new Set(componentFolders.map((folder) => folder.name));

		for (const folder of componentFolders) {
			const viewSource = readViewSource(join(componentDirectory, folder.name));
			const stylesheetPath = join(componentDirectory, folder.name, `${folder.name}.css`);
			let stylesheetSource: string;

			try {
				stylesheetSource = readFileSync(stylesheetPath, 'utf8');
			} catch {
				continue;
			}
			if (!viewSource) {
				continue;
			}

			const expected = new Set<string>();
			for (const match of viewSource.matchAll(componentImportPattern)) {
				const [, bindings, importPath] = match;
				const dependency = componentNameFromImport(importPath);
				if (
					dependency !== folder.name &&
					componentNames.has(dependency) &&
					renderedComponentName(bindings, viewSource)
				) {
					expected.add(dependency);
				}
			}

			if (primitiveStylePattern.test(viewSource)) {
				expected.add('primitives');
			}
			for (const dependency of classStyleDependencies) {
				if (dependency.component !== folder.name && dependency.pattern.test(viewSource)) {
					expected.add(dependency.component);
				}
			}

			expect(manifest.components[folder.name]?.direct, `${folder.name} style dependencies`).toEqual(
				[...expected].sort(),
			);
			expect(stylesheetSource, `${folder.name} stylesheet must stay atomic`).not.toMatch(/^@import /m);
		}
	});
});
