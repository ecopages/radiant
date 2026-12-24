/**
 * Generates the `exports` map in package.json and `src/style-dependencies.json`, the stylesheets each block needs.
 *
 * Run with: pnpm run generate:exports
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { listEntryFolders, writeIfChanged, writePackageExports } from '../../../scripts/package-exports.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const BLOCKS_DIR = path.join(ROOT, 'src', 'blocks');
const UI_STYLES = path.join(ROOT, '..', 'radiant-ui', 'src', 'styles', 'style-dependencies.json');
const UI_IMPORT = /import\s+\{[^}]*\}\s+from\s+'@ecopages\/radiant-ui\/([\w-]+)(\/view)?'/g;
const ICON_IMPORT = /from\s+'@ecopages\/radiant-ui\/icons'/;
const LOCAL_IMPORT = /from\s+'(\.{1,2}\/[^']+)'/g;

type Styles = Record<string, { styles: string[] } | undefined>;
type UiStyles = { components: Styles; views: Styles };

const uiStyles = JSON.parse(readFileSync(UI_STYLES, 'utf8')) as UiStyles;
const blocks = listEntryFolders(BLOCKS_DIR);

/** The source of a block's view and of the local modules it imports. */
function sourceOf(file: string, seen = new Set<string>()): string {
	if (seen.has(file)) return '';
	seen.add(file);
	const source = readFileSync(file, 'utf8');
	const imported = Array.from(source.matchAll(LOCAL_IMPORT), ([, specifier]) => {
		const target = path.resolve(path.dirname(file), specifier);
		return existsSync(`${target}.tsx`) ? sourceOf(`${target}.tsx`, seen) : '';
	});
	return [source, ...imported].join('\n');
}

/**
 * The components a block renders, in import order, with the stylesheets of the entry it imports. Entries without a
 * stylesheet, such as `cx`, are left out.
 */
function componentsOf(source: string) {
	return Array.from(source.matchAll(UI_IMPORT), ([, name, view]) => ({
		name,
		styles: (view ? uiStyles.views : uiStyles.components)[name]?.styles,
	})).filter((component) => component.styles !== undefined);
}

const manifest = Object.fromEntries(
	blocks.map((block) => {
		const source = sourceOf(path.join(BLOCKS_DIR, block, `${block}.tsx`));
		const components = componentsOf(source);
		const styles = [
			/** Icons take their size from the shared primitives, which no component entry brings. */
			...(ICON_IMPORT.test(source) ? ['@ecopages/radiant-ui/primitives.css'] : []),
			...components.flatMap(({ styles }) => styles ?? []),
		];
		return [
			block,
			{
				components: [...new Set(components.map(({ name }) => name))],
				styles: [...new Set([...styles, `@ecopages/radiant-blocks/${block}/styles.css`])],
			},
		];
	}),
);

const exports: Record<string, unknown> = {
	'./package.json': './package.json',
	'./style-dependencies': { default: './dist/style-dependencies.json' },
	/** The optional script of the arrow buttons. */
	'./arrows': { types: './dist/lib/arrows.d.ts', import: './dist/lib/arrows.js' },
	/** The optional script of the passkey button. */
	'./passkey': { types: './dist/lib/passkey.d.ts', import: './dist/lib/passkey.js' },
};
for (const block of blocks) {
	exports[`./${block}`] = {
		types: `./dist/blocks/${block}/index.d.ts`,
		import: `./dist/blocks/${block}/index.js`,
	};
	exports[`./${block}/styles.css`] = { default: `./dist/blocks/${block}/${block}.css` };
}

writePackageExports(path.join(ROOT, 'package.json'), exports);
writeIfChanged(
	path.join(ROOT, 'src', 'style-dependencies.json'),
	`${JSON.stringify({ blocks: manifest }, null, '\t')}\n`,
);

console.log(`[generate-exports] ${blocks.length} blocks: ${blocks.join(', ')}`);
