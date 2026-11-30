/**
 * Generates the `exports` map in package.json, the root barrel, and
 * `src/styles/styles.css` (all component CSS, no theme).
 *
 * Run with: bun run generate:exports
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import {
	componentCssDistPath,
	componentCssExportKey,
	isOptionalComponentSkin,
	listComponentCssFiles,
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
const CLASS_STYLE_DEPENDENCIES = [{ pattern: /rui-button/, component: 'button' }];

type PackageJson = Record<string, unknown> & { exports?: Record<string, unknown> };
type StyleDependencyManifest = Record<string, { direct: string[]; styles: string[] }>;

/**
 * Writes `content` to `file` only when it differs from what is there.
 *
 * @remarks
 * A dev server that links this package restarts when any of its files changes, and a rewrite with identical content
 * still changes the modification time. Skipping the write keeps `pnpm dev` from restarting a server that is
 * already running.
 */
function writeIfChanged(file: string, content: string): void {
	if (existsSync(file) && readFileSync(file, 'utf8') === content) return;
	writeFileSync(file, content);
}

function listComponents(): string[] {
	return readdirSync(UI_DIR, { withFileTypes: true })
		.filter((entry) => entry.isDirectory() && existsSync(path.join(UI_DIR, entry.name, 'index.ts')))
		.map((entry) => entry.name)
		.sort();
}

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

function directStyleDependencies(component: string, components: Set<string>): string[] {
	const viewPath = path.join(UI_DIR, component, `${component}.tsx`);
	if (!existsSync(viewPath)) {
		return [];
	}

	const viewSource = readFileSync(viewPath, 'utf8');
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
		components.map((component) => [component, directStyleDependencies(component, componentSet)]),
	);

	function resolve(component: string, seen = new Set<string>()): string[] {
		if (seen.has(component)) {
			return [];
		}
		seen.add(component);

		const resolved: string[] = [];
		for (const dependency of direct.get(component) ?? []) {
			if (dependency !== 'primitives') {
				resolved.push(...resolve(dependency, seen));
			}
			resolved.push(dependency);
		}
		return [...new Set(resolved)];
	}

	return Object.fromEntries(
		components.map((component) => {
			const dependencies = resolve(component);
			return [
				component,
				{ direct: direct.get(component) ?? [], styles: [...dependencies, component].map(styleSpecifier) },
			];
		}),
	);
}

const components = listComponents();

if (components.length === 0) {
	console.error('[generate-exports] no components found in src/components/ui');
	process.exit(1);
}

const packageJson = JSON.parse(readFileSync(PACKAGE_JSON_PATH, 'utf8')) as PackageJson;
packageJson.exports = buildExportsMap(components);
/* Tabs, matching the repo's Prettier config — two spaces reformatted all ~490 lines on
   every build, so each release commit carried a whole-file whitespace diff. */
writeIfChanged(PACKAGE_JSON_PATH, `${JSON.stringify(packageJson, null, '\t')}\n`);

writeIfChanged(BARREL_PATH, buildBarrel(components));
writeIfChanged(STYLES_CSS_PATH, buildStylesEntry(components));
writeIfChanged(SEMANTIC_CSS_PATH, buildSemanticAliasBlock(readFileSync(SEMANTIC_CSS_PATH, 'utf8')));
writeIfChanged(
	STYLE_DEPENDENCIES_PATH,
	`${JSON.stringify({ components: buildStyleDependencyManifest(components) }, null, '\t')}\n`,
);

console.log(`[generate-exports] ${components.length} components: ${components.join(', ')}`);
