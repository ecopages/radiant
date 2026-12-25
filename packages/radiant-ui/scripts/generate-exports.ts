/**
 * Generates the `exports` map in package.json, the root barrel, and
 * `src/styles/styles.css` (all component CSS, no theme).
 *
 * Run with: bun run generate:exports
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { listEntryFolders, writeIfChanged, writePackageExports } from '../../../scripts/package-exports.ts';
import {
	componentCssDistPath,
	componentCssExportKey,
	isOptionalComponentSkin,
	listComponentCssFiles,
	readPlainViewSource,
	readViewSource,
} from './component-style-files.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const UI_DIR = path.join(ROOT, 'src', 'components', 'ui');
const PACKAGE_JSON_PATH = path.join(ROOT, 'package.json');
const BARREL_PATH = path.join(ROOT, 'src', 'index.ts');
const SEMANTIC_CSS_PATH = path.join(ROOT, 'src', 'styles', 'tokens', 'semantic.css');
const STYLES_CSS_PATH = path.join(ROOT, 'src', 'styles', 'styles.css');
const STYLE_DEPENDENCIES_PATH = path.join(ROOT, 'src', 'styles', 'style-dependencies.json');
const COMPONENT_IMPORT_PATTERN = /import\s+(?:type\s+)?\{([\s\S]*?)\}\s+from\s+'(\.\.\/[^']+)'/g;
const PRIMITIVE_STYLE_PATTERN = /rui-(?:control-toggle|popover|floating|icon)|<RuiIcon[A-Z]/;
/** Styles that a class in a view stands for, such as those of the rows its element draws, which no import shows. */
const CLASS_STYLE_DEPENDENCIES = [
	{ pattern: /rui-button/, component: 'button' },
	{ pattern: /rui-attachment-group|rui-file-upload__list/, component: 'attachment' },
	{ pattern: /rui-file-upload__list/, component: 'button' },
	{ pattern: /rui-file-upload__list/, component: 'primitives' },
];

type StyleDependencies = Record<string, { direct: string[]; styles: string[] }>;

/** The stylesheets of each component, and in `views` those of the entries that end in `/view`, by component. */
type StyleDependencyManifest = { components: StyleDependencies; views: StyleDependencies };

function cssExport(relativeDistPath: string): { default: string } {
	return { default: `./dist/styles/${relativeDistPath}` };
}

function componentCssExport(name: string, filename: string): { default: string } {
	return { default: componentCssDistPath(name, filename) };
}

function buildComponentStyleExports(name: string): Record<string, { default: string }> {
	const dir = path.join(UI_DIR, name);
	const exports: Record<string, { default: string }> = {};

	for (const filename of listComponentCssFiles(dir)) {
		exports[componentCssExportKey(name, filename)] = componentCssExport(name, filename);
	}

	return exports;
}

function buildStaticStyleExports(): Record<string, { default: string }> {
	const tokenPaths = [
		'tokens/colors/rui-default.css',
		'tokens/foundation.css',
		'tokens/semantic.css',
		'tokens/spacing/comfortable.css',
		'tokens/spacing/compact.css',
		'tokens/spacing/default.css',
		'tokens/spacing/wide.css',
		'tokens/radius/edgy.css',
		'tokens/radius/sharp.css',
		'tokens/radius/default.css',
		'tokens/radius/soft.css',
		'tokens/elevation/default.css',
		'tokens/elevation/flat.css',
		'tokens/typography/default.css',
		'tokens/motion/default.css',
		'tokens/motion/snappy.css',
		'tokens/system.css',
		'themes/default.css',
		'styles.css',
		'primitives.css',
		'radiant-ui.css',
		'radiant-ui-core.css',
	];

	const exports: Record<string, { default: string }> = {};
	for (const file of tokenPaths) {
		const key =
			file === 'styles.css'
				? './styles.css'
				: file === 'primitives.css'
					? './primitives.css'
					: file === 'radiant-ui.css'
						? './radiant-ui.css'
						: file === 'radiant-ui-core.css'
							? './radiant-ui-core.css'
							: `./${file.replace(/\.css$/, '')}`;
		exports[key] = cssExport(file);
	}
	exports['./style-dependencies'] = { default: './dist/styles/style-dependencies.json' };
	return exports;
}

function buildExportsMap(components: string[]): Record<string, unknown> {
	const exports: Record<string, unknown> = {
		'./package.json': './package.json',
		'.': {
			types: './dist/index.d.ts',
			import: './dist/index.js',
		},
		'./cx': {
			types: './dist/lib/cx.d.ts',
			import: './dist/cx.js',
		},
		'./aria': {
			types: './dist/lib/aria.d.ts',
			import: './dist/aria.js',
		},
		'./controllers': {
			types: './dist/controllers.d.ts',
			import: './dist/controllers.js',
		},
		'./helpers': {
			types: './dist/helpers.d.ts',
			import: './dist/helpers.js',
		},
		'./icons': {
			types: './dist/lib/icons/index.d.ts',
			import: './dist/lib/icons/index.js',
		},
		...buildStaticStyleExports(),
	};

	for (const name of components) {
		exports[`./${name}`] = {
			types: `./dist/components/ui/${name}/index.d.ts`,
			import: `./dist/components/ui/${name}/index.js`,
		};
		/** The parts of a component that need no custom element, loaded without registering one. */
		if (existsSync(path.join(UI_DIR, name, 'view.ts'))) {
			exports[`./${name}/view`] = {
				types: `./dist/components/ui/${name}/view.d.ts`,
				import: `./dist/components/ui/${name}/view.js`,
			};
		}
		Object.assign(exports, buildComponentStyleExports(name));
	}

	return exports;
}

function buildBarrel(components: string[]): string {
	const lines = components.map((name) => `export * from './components/ui/${name}';`);
	return `/**\n * Generated by scripts/generate-exports.ts — do not edit by hand.\n * Importing the root entry registers every radiant-ui custom element.\n */\nexport { withDefaultAriaLabel } from './lib/aria';\nexport { cx } from './lib/cx';\nexport * from './lib/icons';\n${lines.join('\n')}\n`;
}

function buildStylesEntry(components: string[]): string {
	const imports = [
		'/**',
		' * All component styles (no theme). Import `@ecopages/radiant-ui/themes/default` separately.',
		' * Generated by scripts/generate-exports.ts — do not edit by hand.',
		' */',
		"@import './primitives.css';",
		...components.flatMap((name) => {
			const dir = path.join(UI_DIR, name);
			return listComponentCssFiles(dir)
				.filter((filename) => !isOptionalComponentSkin(name, filename))
				.map((filename) => `@import '../components/ui/${name}/${filename}';`);
		}),
		'',
	];
	return imports.join('\n');
}

/**
 * Rewrites the `:where(:root, .dark, .light)` block of `semantic.css` from the `--color-*`
 * aliases of its `@theme inline` block, so each alias is declared once by hand.
 *
 * @remarks `@theme inline` omits the aliases from compiled `:root`, so the block cannot be dropped.
 * The palette tokens hold `light-dark()`, so a nested region resolves the inherited aliases against its own
 * `color-scheme`. A `.dark` or `.light` section that overrides a role (`--primary`) must still re-resolve its
 * aliases against that override, so the block names those sections too.
 */
function buildSemanticAliasBlock(source: string): string {
	const theme = /@theme inline \{([\s\S]*?)\n\}/.exec(source);
	if (!theme) {
		throw new Error('semantic.css: @theme inline block not found');
	}
	const aliases = theme[1].match(/^\s*--color-[\w-]+:[^;]+;/gm) ?? [];
	const declarations = aliases.map((alias) => `\t${alias.trim()}`).join('\n');
	const block = `:where(:root, .dark, .light) {\n${declarations}\n}`;
	if (!/:where\(:root, \.dark, \.light\) \{[\s\S]*?\n\}/.test(source)) {
		throw new Error('semantic.css: :where(:root, .dark, .light) block not found');
	}
	return source.replace(/:where\(:root, \.dark, \.light\) \{[\s\S]*?\n\}/, () => block);
}

function renderedComponentName(bindings: string, viewSource: string): string | undefined {
	const componentNames = bindings.match(/\bRui[A-Z]\w*/g) ?? [];
	return componentNames.find((componentName) => new RegExp(`<${componentName}(?:\\s|/|>)`).test(viewSource));
}

function componentNameFromImport(importPath: string): string {
	return importPath.slice(3).split('/')[0];
}

function directStyleDependencies(component: string, components: Set<string>, viewSource: string): string[] {
	const dependencies = new Set<string>();
	for (const match of viewSource.matchAll(COMPONENT_IMPORT_PATTERN)) {
		const [, bindings, importPath] = match;
		const dependency = componentNameFromImport(importPath);
		if (dependency !== component && components.has(dependency) && renderedComponentName(bindings, viewSource)) {
			dependencies.add(dependency);
		}
	}

	if (PRIMITIVE_STYLE_PATTERN.test(viewSource)) {
		dependencies.add('primitives');
	}
	for (const dependency of CLASS_STYLE_DEPENDENCIES) {
		if (dependency.component !== component && dependency.pattern.test(viewSource)) {
			dependencies.add(dependency.component);
		}
	}

	return [...dependencies].sort();
}

function styleSpecifier(component: string): string {
	return component === 'primitives'
		? '@ecopages/radiant-ui/primitives.css'
		: `@ecopages/radiant-ui/${component}/styles.css`;
}

function buildStyleDependencyManifest(components: string[]): StyleDependencyManifest {
	const componentSet = new Set(components);
	const direct = new Map(
		components.map((component) => [
			component,
			directStyleDependencies(component, componentSet, readViewSource(path.join(UI_DIR, component))),
		]),
	);

	function resolve(dependencies: readonly string[], seen: Set<string>): string[] {
		const resolved: string[] = [];
		for (const dependency of dependencies) {
			if (seen.has(dependency)) {
				continue;
			}
			seen.add(dependency);
			resolved.push(...resolve(direct.get(dependency) ?? [], seen), dependency);
		}
		return resolved;
	}

	const withStyles = (component: string, dependencies: string[]) => ({
		direct: dependencies,
		styles: [...resolve(dependencies, new Set([component])), component].map(styleSpecifier),
	});

	return {
		components: Object.fromEntries(
			components.map((component) => [component, withStyles(component, direct.get(component) ?? [])]),
		),
		views: Object.fromEntries(
			components.flatMap((component) => {
				const source = readPlainViewSource(path.join(UI_DIR, component));
				return source === ''
					? []
					: [[component, withStyles(component, directStyleDependencies(component, componentSet, source))]];
			}),
		),
	};
}

const components = listEntryFolders(UI_DIR);

if (components.length === 0) {
	console.error('[generate-exports] no components found in src/components/ui');
	process.exit(1);
}

writePackageExports(PACKAGE_JSON_PATH, buildExportsMap(components));
writeIfChanged(BARREL_PATH, buildBarrel(components));
writeIfChanged(STYLES_CSS_PATH, buildStylesEntry(components));
writeIfChanged(SEMANTIC_CSS_PATH, buildSemanticAliasBlock(readFileSync(SEMANTIC_CSS_PATH, 'utf8')));
writeIfChanged(STYLE_DEPENDENCIES_PATH, `${JSON.stringify(buildStyleDependencyManifest(components), null, '\t')}\n`);

console.log(`[generate-exports] ${components.length} components: ${components.join(', ')}`);
