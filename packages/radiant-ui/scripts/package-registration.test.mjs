import assert from 'node:assert/strict';
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import path, { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

function declarationFiles(directory) {
	const files = [];

	for (const entry of readdirSync(directory, { withFileTypes: true })) {
		const entryPath = join(directory, entry.name);
		if (entry.isDirectory()) {
			files.push(...declarationFiles(entryPath));
		} else if (entry.name.endsWith('.d.ts')) {
			files.push(entryPath);
		}
	}

	return files;
}

test('published declarations do not expose source path aliases', () => {
	const distPath = fileURLToPath(new URL('../dist/', import.meta.url));
	const aliasImports = declarationFiles(distPath).filter((file) => /['"]@\//.test(readFileSync(file, 'utf8')));

	assert.deepEqual(aliasImports, [], `Declaration files contain unresolved @/ imports:\n${aliasImports.join('\n')}`);
});

test('every file the exports map names is in the build', () => {
	const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
	const files = Object.values(packageJson.exports).flatMap((entry) =>
		typeof entry === 'string' ? [entry] : Object.values(entry),
	);

	assert.deepEqual(
		files.filter((file) => !existsSync(new URL(`../${file}`, import.meta.url))),
		[],
	);
});

test('every view entry loads in plain Node, so it registers no custom element', () => {
	const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
	const entries = Object.keys(packageJson.exports)
		.filter((key) => key.endsWith('/view'))
		.map((key) => `@ecopages/radiant-ui${key.slice(1)}`);
	assert.ok(entries.length > 0);
	const script = `for (const entry of ${JSON.stringify(entries)}) await import(entry);`;
	const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
		cwd: fileURLToPath(new URL('../', import.meta.url)),
		encoding: 'utf8',
	});
	assert.equal(result.status, 0, result.stderr.slice(-600));
});

test('built custom-element declarations expose tag props to package consumers', () => {
	const here = fileURLToPath(new URL('.', import.meta.url));
	const packageRoot = resolve(here, '..');
	const repoRoot = resolve(packageRoot, '../..');
	const scratch = mkdtempSync(join(tmpdir(), 'radiant-ui-consumer-types-'));
	const scope = join(scratch, 'node_modules/@ecopages');

	try {
		mkdirSync(scope, { recursive: true });
		for (const name of ['jsx', 'radiant', 'signals']) {
			const dist = join(repoRoot, 'packages', name, 'dist');
			assert.ok(existsSync(join(dist, 'package.json')), `packages/${name}/dist is missing: build it first`);
			symlinkSync(dist, join(scope, name), 'dir');
		}
		symlinkSync(packageRoot, join(scope, 'radiant-ui'), 'dir');
		copyFileSync(join(here, 'consumer-types/consumer.tsx'), join(scratch, 'consumer.tsx'));
		writeFileSync(
			join(scratch, 'tsconfig.json'),
			JSON.stringify({
				extends: resolve(repoRoot, 'tsconfig.json'),
				compilerOptions: {
					declaration: true,
					emitDeclarationOnly: true,
					jsxImportSource: '@ecopages/jsx',
					noEmit: false,
					outDir: 'out',
					rootDir: '.',
				},
				include: ['consumer.tsx'],
			}),
		);

		const tsc = join(dirname(createRequire(import.meta.url).resolve('typescript/package.json')), 'bin/tsc');
		const result = spawnSync(process.execPath, [tsc, '-p', join(scratch, 'tsconfig.json')], { encoding: 'utf8' });
		assert.equal(result.status, 0, result.stderr || result.stdout);
	} finally {
		rmSync(scratch, { recursive: true, force: true });
	}
});

test('published default theme keeps its Radiant Default color and geometry controls', () => {
	const readStyle = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
	const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
	const theme = readStyle('../dist/styles/themes/default.css');
	const colors = readStyle('../dist/styles/tokens/colors/rui-default.css');
	const roles = readStyle('../dist/styles/tokens/presets/colors/rui-default.css');
	const spacing = readStyle('../dist/styles/tokens/spacing/default.css');
	const spacingScale = readStyle('../dist/styles/tokens/spacing/scale-bridge.css');
	const radius = readStyle('../dist/styles/tokens/radius/default.css');
	const themeExports = Object.keys(packageJson.exports).filter((key) => key.startsWith('./themes/'));

	assert.deepEqual(themeExports, ['./themes/default']);
	assert.match(theme, /--font-sans:/);
	assert.match(theme, /--font-heading:/);
	assert.match(theme, /--font-mono:/);
	assert.match(theme, /--rui-border-alpha:\s*11%/);
	assert.match(roles, /--rui-control-border-color:\s*var\(--color-rui-default-500\)/);
	assert.match(colors, /--rui-neutral:\s*oklch/);
	assert.match(colors, /--rui-primary:\s*oklch/);
	assert.match(colors, /oklch\(from var\(--rui-primary\)/);
	assert.match(colors, /--rui-secondary:\s*oklch/);
	assert.match(colors, /oklch\(from var\(--rui-secondary\)/);
	assert.match(
		roles,
		/--rui-border-color:\s*light-dark\(\s*oklch\(from var\(--color-rui-default-900\) l c h\),\s*oklch\(from var\(--color-rui-default-50\) l c h\)\s*\)/,
	);
	assert.match(roles, /--border:\s*oklch\(from var\(--rui-border-color\) l c h \/ var\(--rui-border-alpha\)\)/);
	assert.match(spacingScale, /--rui-density:\s*1/);
	assert.match(spacing, /--space-1:\s*calc\(0\.25rem \* var\(--rui-density\)\)/);
	assert.match(radius, /--rui-radius-scale:\s*0\.7/);
	assert.match(radius, /--border-radius-md:\s*calc\(0\.375rem \* var\(--rui-radius-scale\)\)/);
});

for (const [entry, view, value, expectedInputs] of [
	['date-field', 'RuiDateField', '2026-08-07', 1],
	['date-range-picker', 'RuiDateRangePicker', '2026-08-07/2026-08-14', 2],
]) {
	test(`${entry} registers and server-renders its nested hosts from the built package`, () => {
		const result = spawnSync(
			process.execPath,
			[
				'--input-type=module',
				'-e',
				`
import assert from 'node:assert/strict';
import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
const { ${view}: View } = await import('@ecopages/radiant-ui/${entry}');
for (const tag of ['rui-${entry}', 'rui-date-input', 'rui-calendar']) {
    assert.ok(customElements.get(tag), tag);
}
const html = withRadiantServerCustomElementRenderBridge(() =>
    renderToString(View({ value: '${value}', locale: 'en-US' }), { mode: 'hydrate' }),
);
const inputs = [...html.matchAll(/<rui-date-input\\b[\\s\\S]*?<\\/rui-date-input>/g)];
assert.equal(inputs.length, ${expectedInputs});
assert.ok(html.includes('data-calendar-grid'));
for (const [input] of inputs) {
    assert.ok(input.includes('data-date-segment'));
    assert.ok(input.includes('>2026</span>'));
}
`,
			],
			{ cwd: new URL('..', import.meta.url), encoding: 'utf8' },
		);

		assert.equal(result.status, 0, result.stderr || result.stdout);
	});
}

test('sidebar registers and server-renders rui-sidebar-trigger from the built package', () => {
	const result = spawnSync(
		process.execPath,
		[
			'--input-type=module',
			'-e',
			`
import assert from 'node:assert/strict';
import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
const { RuiSidebarTrigger } = await import('@ecopages/radiant-ui/sidebar');
assert.ok(customElements.get('rui-sidebar'));
assert.ok(customElements.get('rui-sidebar-trigger'));
const html = withRadiantServerCustomElementRenderBridge(() =>
    renderToString(RuiSidebarTrigger({ controls: 'docs-sidebar', placement: 'inset', triggerLabel: 'Open navigation' })),
);
assert.ok(html.includes('data-ref="button"'));
assert.ok(html.includes('placement="inset"'));
assert.ok(html.includes('>Open navigation') || html.includes('aria-label="Open navigation"'));
`,
		],
		{ cwd: new URL('..', import.meta.url), encoding: 'utf8' },
	);

	assert.equal(result.status, 0, result.stderr || result.stdout);
});

test('compiled radiant-ui.css declares every semantic --color-* alias on :root', () => {
	const root = new URL('..', import.meta.url);
	const source = readFileSync(new URL('src/styles/tokens/semantic.css', root), 'utf8');
	const compiled = readFileSync(new URL('dist/styles/radiant-ui.css', root), 'utf8');
	const aliases = [...new Set(source.match(/--color-[\w-]+(?=:)/g))];
	const rootBlocks = [...compiled.matchAll(/(^|\n)([^{}\n@][^{}]*)\{([^{}]*)\}/g)]
		.filter((block) => /:root/.test(block[2]))
		.map((block) => block[3])
		.join('\n');

	assert.ok(aliases.length > 50, 'expected the semantic alias list to be read from source');
	const missing = aliases.filter((alias) => !new RegExp(`${alias}\\s*:`).test(rootBlocks));
	assert.deepEqual(missing, []);
});

test('semantic.css declares the :root/.dark/.light alias block from its @theme inline block', () => {
	const source = readFileSync(new URL('../src/styles/tokens/semantic.css', import.meta.url), 'utf8');
	const declarations = (block) => block.match(/--color-[\w-]+:[^;]+;/g)?.map((d) => d.replace(/\s+/g, ' '));
	const theme = declarations(/@theme inline \{([\s\S]*?)\n\}/.exec(source)?.[1] ?? '');
	const roots = declarations(/:where\(:root, \.dark, \.light\) \{([\s\S]*?)\n\}/.exec(source)?.[1] ?? '');

	assert.ok(theme?.length > 50);
	assert.deepEqual(roots, theme, 'run `pnpm --filter @ecopages/radiant-ui generate:exports`');
});

test('a consumer bundle keeps the registrations in shared chunks', async () => {
	assert.deepEqual(await definedTags('checkbox-group', ['rui-checkbox-group', 'rui-checkbox']), [
		'rui-checkbox-group',
		'rui-checkbox',
	]);
});

test('every dist/chunks file matches a sideEffects glob', () => {
	const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
	const chunks = readdirSync(new URL('../dist/chunks/', import.meta.url)).filter((file) => file.endsWith('.js'));
	const globs = packageJson.sideEffects.map((glob) => path.posix.normalize(glob));

	assert.ok(chunks.length > 0, 'expected dist/chunks to hold the shared chunks');
	const unmatched = chunks.filter(
		(file) => !globs.some((glob) => path.posix.matchesGlob(`dist/chunks/${file}`, glob)),
	);
	assert.deepEqual(unmatched, []);
});

/**
 * Collects the body of every top-level-in-layer rule, balancing braces, so repeated
 * nested blocks inside one rule can be detected without a CSS parser.
 */
function findRepeatedNestedBlocks(css) {
	const repeats = [];
	const stack = [];
	let start = 0;
	for (let i = 0; i < css.length; i++) {
		const char = css[i];
		if (char === '{') {
			stack.push({ header: css.slice(start, i).trim(), open: i + 1, children: new Map() });
			start = i + 1;
		} else if (char === '}') {
			const block = stack.pop();
			const text = `${block.header}{${css.slice(block.open, i)}}`;
			const parent = stack[stack.length - 1];
			if (parent && block.header.startsWith('@media') && !parent.header.startsWith('@layer')) {
				parent.children.set(text, (parent.children.get(text) ?? 0) + 1);
			}
			for (const [child, count] of block.children) {
				if (count > 1) repeats.push(`${block.header} x${count}: ${child}`);
			}
			start = i + 1;
		} else if (char === ';') {
			start = i + 1;
		}
	}
	return repeats;
}

test('built aggregate stylesheets do not repeat an @media block inside one rule', () => {
	const stylesPath = fileURLToPath(new URL('../dist/styles/', import.meta.url));
	for (const file of ['styles.css']) {
		const repeats = findRepeatedNestedBlocks(readFileSync(join(stylesPath, file), 'utf8'));
		assert.deepEqual(repeats.slice(0, 3), [], `${file} repeats nested @media blocks (${repeats.length} rules)`);
	}
});

const externalPackages = [
	'@ecopages/jsx',
	'@ecopages/jsx/*',
	'@ecopages/radiant',
	'@ecopages/radiant/*',
	'@ecopages/signals',
	'@ecopages/signals/*',
	'*.css',
];

async function bundleConsumer(source) {
	const result = await build({
		stdin: { contents: source, resolveDir: fileURLToPath(new URL('..', import.meta.url)) },
		bundle: true,
		write: false,
		format: 'esm',
		treeShaking: true,
		external: externalPackages,
	});
	return result.outputFiles[0].text;
}

/** Runs a consumer bundle in Node with the SSR DOM and returns what it printed, parsed as JSON. */
function runBundle(output) {
	const result = spawnSync(
		process.execPath,
		['--import', '@ecopages/radiant/server/install-ssr-runtime', '--input-type=module'],
		{ cwd: new URL('..', import.meta.url), encoding: 'utf8', input: output },
	);
	assert.equal(result.status, 0, result.stderr || result.stdout);
	return JSON.parse(result.stdout);
}

/** The `tags` defined by a consumer bundle that imports `entry` and nothing else. */
async function definedTags(entry, tags) {
	const output = await bundleConsumer(`
		import '@ecopages/radiant-ui/${entry}';
		console.log(JSON.stringify(${JSON.stringify(tags)}.filter((tag) => customElements.get(tag))));
	`);
	return runBundle(output);
}

/**
 * The source files behind a consumer bundle of `entry`, read from the sourcemaps of the built files it takes:
 * `initial` are loaded with the app, `all` adds the ones a dynamic import loads later.
 */
async function bundledSources(entry) {
	const packageRoot = fileURLToPath(new URL('..', import.meta.url));
	const { metafile } = await build({
		absWorkingDir: packageRoot,
		stdin: { contents: `import '@ecopages/radiant-ui/${entry}';`, resolveDir: packageRoot },
		bundle: true,
		write: false,
		metafile: true,
		splitting: true,
		outdir: 'out',
		format: 'esm',
		external: externalPackages,
	});
	const { outputs } = metafile;
	const initial = new Set([Object.keys(outputs).find((file) => outputs[file].entryPoint === '<stdin>')]);
	for (const file of initial) {
		for (const imported of outputs[file].imports) {
			if (imported.kind === 'import-statement' && outputs[imported.path]) initial.add(imported.path);
		}
	}
	const sourcesOf = (files) =>
		[...files]
			.flatMap((file) => Object.entries(outputs[file].inputs))
			.filter(([input, { bytesInOutput }]) => bytesInOutput > 0 && existsSync(join(packageRoot, `${input}.map`)))
			.flatMap(([input]) => JSON.parse(readFileSync(join(packageRoot, `${input}.map`), 'utf8')).sources)
			.map((source) => path.posix.basename(source));

	return { initial: sourcesOf(initial), all: sourcesOf(Object.keys(outputs)) };
}

for (const { entry, used, markers } of [
	{
		entry: '@ecopages/radiant-ui/controllers',
		used: 'createSwipeController',
		markers: ['data-sortable-state', 'MutationObserver', 'ResizeObserver'],
	},
	{
		entry: '@ecopages/radiant-ui/helpers',
		used: 'cycleValue',
		markers: ['PageDown', 'formatToParts', 'search'],
	},
]) {
	test(`importing ${used} from ${entry} leaves the other exports out of the bundle`, async () => {
		const everything = await bundleConsumer(`import * as all from '${entry}'; console.log(all);`);
		const single = await bundleConsumer(`import { ${used} } from '${entry}'; console.log(${used});`);

		for (const marker of markers) {
			assert.ok(everything.includes(marker), `${marker} is expected in the full ${entry} bundle`);
			assert.ok(!single.includes(marker), `${marker} survived a bundle that imports only ${used}`);
		}
		assert.ok(
			single.length < everything.length / 4,
			'the single-export bundle should be a small part of the entry',
		);
	});
}

test('the helpers entry imports and runs without a DOM', () => {
	const result = spawnSync(
		process.execPath,
		[
			'--input-type=module',
			'-e',
			`
import assert from 'node:assert/strict';
assert.equal(typeof window, 'undefined');
assert.equal(typeof document, 'undefined');
const helpers = await import('@ecopages/radiant-ui/helpers');
const weeks = helpers.buildCalendarMonth(2026, 10, { locale: 'en-US', value: '2026-11-14' });
assert.ok(weeks.flat().some((cell) => cell.iso === '2026-11-14' && cell.isSelected));
assert.equal(helpers.textContains('Crème brûlée', 'creme'), true);
assert.equal(helpers.cycleValue(['a', 'b'], 'b'), 'a');
assert.equal(helpers.resolveColorScheme('system', true), 'dark');
assert.match(helpers.colorSchemeBootScript({ attribute: 'data-theme' }), /prefers-color-scheme/);
assert.deepEqual(helpers.reorder(['a', 'b', 'c'], 0, 2), ['b', 'c', 'a']);
assert.match(helpers.uniqueId('rui'), /^rui-/);
`,
		],
		{ cwd: new URL('..', import.meta.url), encoding: 'utf8' },
	);

	assert.equal(result.status, 0, result.stderr || result.stdout);
});

test('the cx and aria entries resolve to emitted JavaScript and declarations', () => {
	const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
	const packageRoot = fileURLToPath(new URL('..', import.meta.url));
	for (const [entry, name] of [
		['cx', 'cx'],
		['aria', 'withDefaultAriaLabel'],
	]) {
		const target = packageJson.exports[`./${entry}`];
		assert.ok(existsSync(join(packageRoot, target.import)), `${target.import} is missing`);
		assert.ok(existsSync(join(packageRoot, target.types)), `${target.types} is missing`);
		assert.match(readFileSync(join(packageRoot, target.types), 'utf8'), new RegExp(name));
	}

	const result = spawnSync(
		process.execPath,
		[
			'--input-type=module',
			'-e',
			`
import assert from 'node:assert/strict';
const { cx } = await import('@ecopages/radiant-ui/cx');
const { withDefaultAriaLabel } = await import('@ecopages/radiant-ui/aria');
assert.equal(cx('a', false, 'b'), 'a b');
assert.deepEqual(withDefaultAriaLabel(undefined, 'Name'), { label: 'Name' });
`,
		],
		{ cwd: new URL('..', import.meta.url), encoding: 'utf8' },
	);

	assert.equal(result.status, 0, result.stderr || result.stdout);
});

const catalogControls = [
	'checkbox',
	'checkbox-group',
	'combobox',
	'date-field',
	'date-input',
	'date-range-picker',
	'knob',
	'listbox',
	'number-field',
	'radio-group',
	'select',
	'slider',
	'switch',
	'tag-group',
];

/**
 * Bundles `entries` as a consumer would, runs the bundle and returns the catalog controls it holds a field adapter for.
 *
 * @remarks A catalog control without its adapter reads as its `value` attribute, which the probe leaves out, or, for a
 * control with native inputs, as those inputs, of which the probe shows none, so it reads empty or unchecked. A checkbox group's own
 * adapter reads its `rui-checkbox` members, so the probe has one. A knob and a slider only
 * take a numeric `value`.
 */
async function heldAdapters(entries) {
	const output = await bundleConsumer(`
		${entries.map((entry) => `import '@ecopages/radiant-ui/${entry}';`).join('\n')}
		import { readControlValue } from '@ecopages/radiant-ui/form';
		const probe = (entry) => ({
			localName: 'rui-' + entry,
			value: entry === 'knob' || entry === 'slider' ? 3 : 'probe',
			getAttribute: () => null,
			hasAttribute: () => false,
			querySelector: () => ({ checked: true, valueAsNumber: 3 }),
			querySelectorAll: (selector) => (selector === 'rui-checkbox' ? [probe(entry)] : []),
		});
		console.log(JSON.stringify(${JSON.stringify(catalogControls)}.filter((entry) => !['', 'false'].includes(String(readControlValue(probe(entry)))))));
	`);
	return runBundle(output);
}

test('a consumer bundle keeps the field adapter of every control it imports', async () => {
	for (const entry of catalogControls) {
		const held = await heldAdapters([entry]);

		assert.ok(held.includes(entry), `the rui-${entry} adapter was tree-shaken away`);
	}
});

test('a consumer bundle holds no field adapter of the controls it does not import', async () => {
	assert.deepEqual(await heldAdapters(['field', 'input', 'select', 'combobox']), ['combobox', 'listbox', 'select']);
});

for (const control of ['select', 'combobox']) {
	test(`a single ${control} defines no tag group`, async () => {
		assert.deepEqual(await definedTags(control, [`rui-${control}`, 'rui-listbox', 'rui-tag-group']), [
			`rui-${control}`,
			'rui-listbox',
		]);
	});

	test(`the chip wrapper a ${control} exports defines no tag group`, async () => {
		const output = await bundleConsumer(`
			import { RuiEmbeddedTagGroup } from '@ecopages/radiant-ui/${control}';
			console.log(JSON.stringify([typeof RuiEmbeddedTagGroup, Boolean(customElements.get('rui-tag-group'))]));
		`);

		assert.deepEqual(runBundle(output), ['function', false]);
	});

	test(`a single ${control} loads neither the tag group, the reorder code nor the chip list`, async () => {
		const multipleOrTagGroupOnly = [
			'tag-group.script.tsx',
			'sortable-controller.ts',
			'sortable-order.ts',
			'sortable-messages.ts',
			'announcer-controller.ts',
			'chip-list.ts',
		];
		const single = await bundledSources(control);
		const tagGroup = await bundledSources('tag-group');

		assert.deepEqual(
			multipleOrTagGroupOnly.filter((source) => tagGroup.initial.includes(source)),
			multipleOrTagGroupOnly,
			'the tag group is expected to load all of them',
		);
		assert.deepEqual(
			multipleOrTagGroupOnly.filter((source) => single.initial.includes(source)),
			[],
		);
		assert.ok(single.all.includes('chip-list.ts'), `a multiple ${control} has to be able to load the chip list`);
	});
}
