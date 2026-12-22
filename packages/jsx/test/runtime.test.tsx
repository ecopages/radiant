import { describe, expect, test, vi } from 'vitest';
import { CUSTOM_ELEMENT_TAG_NAME } from '../src/jsx-runtime.ts';

async function loadModule<T>(path: string): Promise<T> {
	return import(/* @vite-ignore */ path) as Promise<T>;
}

const loadJsxRuntime = async () => loadModule<typeof import('../src/jsx-runtime.ts')>('../src/jsx-runtime.ts');
const loadServerRender = async () =>
	loadModule<typeof import('../src/ssr/server-render.ts')>('../src/ssr/server-render.ts');
const loadJsxDevRuntime = async () =>
	loadModule<typeof import('../src/jsx-dev-runtime.ts')>('../src/jsx-dev-runtime.ts');
const loadDevWarnings = async () =>
	loadModule<typeof import('../src/warnings/dev-warnings.ts')>('../src/warnings/dev-warnings.ts');

function expectTemplateResultLike(value: unknown): asserts value is import('../src/jsx-runtime.ts').TemplateResultLike {
	expect(value).toEqual(
		expect.objectContaining({
			['_$rType$']: 1,
			strings: expect.any(Array),
			values: expect.any(Array),
		}),
	);
}

describe('Radiant JSX runtime', () => {
	test('custom-element classes lower to the same template and SSR as their tag', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const tagName = 'jsx-class-form-counter';
		class CounterCard {}
		Object.defineProperty(CounterCard, CUSTOM_ELEMENT_TAG_NAME, { value: tagName });
		const props = {
			class: 'counter',
			'attr:data-state': 'ready',
			children: jsx('span', { children: 'Count: 2' }),
		};
		const classTemplate = jsx(CounterCard as unknown as import('../src/jsx-runtime.ts').JSX.ElementType, props);
		const tagTemplate = jsx(tagName, props);

		expect(classTemplate).toEqual(tagTemplate);
		expect(renderToString(classTemplate)).toBe(renderToString(tagTemplate));
		expect(renderToString(classTemplate, { mode: 'hydrate' })).toBe(
			renderToString(tagTemplate, { mode: 'hydrate' }),
		);
	});

	test('unregistered JSX classes name the class and registration fix', async () => {
		const [{ jsx }] = await Promise.all([loadJsxRuntime()]);

		class UnregisteredCard {}

		expect(() =>
			jsx(UnregisteredCard as unknown as import('../src/jsx-runtime.ts').JSX.ElementType, {}),
		).toThrowError(
			new TypeError(
				'Class UnregisteredCard: use @customElement(...) or customElements.define() before rendering.',
			),
		);
	});

	test('SSR treats nullish child content as empty', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([
			loadJsxRuntime(),
			loadModule<typeof import('../src/ssr/server-render.ts')>('../src/ssr/server-render.ts'),
		]);

		expect(renderToString(jsx('p', { children: undefined }))).toBe('<p></p>');
		expect(renderToString(jsx('p', { children: null }))).toBe('<p></p>');
	});

	test('dev warning helper supports global enablement and once-only warnings', async () => {
		const [
			{ resetRuntimeWarningsForTests, setDevWarningsEnabled },
			{ HYDRATION_INVALID_BINDING_INDEX_WARNING, warnRuntime },
		] = await Promise.all([loadJsxDevRuntime(), loadDevWarnings()]);
		const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

		resetRuntimeWarningsForTests();
		setDevWarningsEnabled(true);

		try {
			warnRuntime(HYDRATION_INVALID_BINDING_INDEX_WARNING, 'first', { code: 'alpha' });
			warnRuntime(HYDRATION_INVALID_BINDING_INDEX_WARNING, 'first', { code: 'alpha' });
			warnRuntime(HYDRATION_INVALID_BINDING_INDEX_WARNING, 'second', { code: 'beta', once: false });
			warnRuntime(HYDRATION_INVALID_BINDING_INDEX_WARNING, 'second', { code: 'beta', once: false });

			expect(warnSpy).toHaveBeenCalledTimes(3);
			warnSpy.mockClear();

			setDevWarningsEnabled(false);
			warnRuntime(HYDRATION_INVALID_BINDING_INDEX_WARNING, 'suppressed', { code: 'gamma' });
			expect(warnSpy).not.toHaveBeenCalled();
		} finally {
			resetRuntimeWarningsForTests();
			setDevWarningsEnabled(undefined);
			warnSpy.mockRestore();
		}
	});

	test('className on a native element is skipped by the production runtime', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);

		expect(renderToString(jsx('div', { className: 'card', id: 'a' }))).toBe('<div id="a"></div>');
	});

	test('a function in a native child, attribute, style or class position is never written out', async () => {
		const [{ jsx, jsxs }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const fn = () => 'secret source';
		const template = jsxs('div', {
			title: fn,
			'attr:data-a': fn,
			'bool:hidden': fn,
			style: fn,
			class: fn,
			classes: fn,
			children: [jsx('span', { children: fn }), jsx('em', { children: [fn, 'kept'] }), 'tail'],
		});

		for (const mode of ['plain', 'hydrate'] as const) {
			const html = renderToString(template, { mode });

			expect(html).not.toContain('secret');
			expect(html).not.toContain('=>');
			expect(html).toContain('kept');
			expect(html).toContain('tail');
			expect(html).not.toContain('title=');
			expect(html).not.toContain('style=');
			expect(html).not.toContain('class=');
			expect(html).not.toMatch(/\bhidden\b/);
		}
	});

	test('a function in a Fragment or textarea child is never written out', async () => {
		const [{ Fragment, jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const fn = () => 'secret source';

		expect(renderToString(jsx(Fragment, { children: fn }))).toBe('');
		expect(renderToString(jsx(Fragment, { children: [fn, 'a'] }))).toBe('a');
		expect(renderToString(jsx('textarea', { children: fn }))).not.toContain('secret');
	});

	test('a function that a signal or subscribable resolves to is never written out, in plain and hydrate mode', async () => {
		const [{ createSubscribableJsxValue, jsx, jsxs }, { renderToString }] = await Promise.all([
			loadJsxRuntime(),
			loadServerRender(),
		]);
		const fn = () => 'secret source';
		const bound = (value: unknown) =>
			createSubscribableJsxValue({ getValue: () => value as never, subscribe: () => () => {} });
		const template = jsxs('p', {
			title: bound(fn),
			style: bound(fn),
			class: ['a', fn],
			classes: [fn],
			'bool:hidden': bound(fn),
			children: ['Before', bound(fn), 'After'],
		});

		for (const mode of ['plain', 'hydrate'] as const) {
			const html = renderToString(template, { mode });

			expect(html).not.toContain('secret');
			expect(html).not.toContain('=>');
			expect(html).not.toContain('title=');
			expect(html).not.toContain('style=');
			expect(html).not.toMatch(/\shidden\b/);
			expect(html).toContain('class="a"');
			expect(html).toContain(mode === 'plain' ? 'BeforeAfter' : 'Before<!--[--><!--]-->After');
		}

		expect(renderToString(jsx('textarea', { children: bound(fn) }))).not.toContain('secret');
	});

	test('a function in a style object value is dropped, in plain and hydrate mode, and warned about once', async () => {
		const [{ jsxDEV: jsx, resetRuntimeWarningsForTests, setDevWarningsEnabled }, { renderToString }] =
			await Promise.all([loadJsxDevRuntime(), loadServerRender()]);
		const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const fn = () => 'secret source';

		resetRuntimeWarningsForTests();
		setDevWarningsEnabled(true);

		try {
			for (const mode of ['plain', 'hydrate'] as const) {
				const html = renderToString(jsx('p', { style: { color: fn, marginTop: '4px' } }), { mode });

				expect(html).toContain('style="margin-top: 4px"');
				expect(html).not.toContain('secret');
			}

			expect(warnSpy.mock.calls.map((call) => String(call[0]))).toEqual([
				expect.stringContaining('Skipped a function in style value color'),
			]);
		} finally {
			resetRuntimeWarningsForTests();
			setDevWarningsEnabled(undefined);
			warnSpy.mockRestore();
		}
	});

	test('a function value is kept for events, prop bindings and custom-element properties', async () => {
		const [{ jsx }, { renderToString }] = await Promise.all([loadJsxRuntime(), loadServerRender()]);
		const fn = () => 'secret source';
		const template = jsx('demo-fn-host', { onThing: fn, 'on:click': fn, 'prop:other': fn, id: 'a' });
		expectTemplateResultLike(template);

		expect(renderToString(template)).toBe('<demo-fn-host id="a"></demo-fn-host>');
		expect(template.parts.map((part) => (part.type === 'attribute' ? part.kind : part.type))).toEqual([
			'prop',
			'event',
			'prop',
			'attr',
		]);
		expect(template.values).toContain(fn);
	});

	test('jsxDEV warns once per position about a function that is skipped, and not where it is a value', async () => {
		const [{ renderToString }, { jsxDEV: jsx, resetRuntimeWarningsForTests, setDevWarningsEnabled }] =
			await Promise.all([loadServerRender(), loadJsxDevRuntime()]);
		const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const fn = () => 'secret source';

		resetRuntimeWarningsForTests();
		setDevWarningsEnabled(true);

		try {
			expect(renderToString(jsx('p', { title: fn, 'bool:hidden': fn, 'attr:data-a': fn, children: fn }))).toBe(
				'<p></p>',
			);
			jsx('p', { title: fn, children: fn });
			jsx('i', { style: fn, class: fn, classes: fn });
			jsx('input', { 'on:click': fn, 'prop:value': fn, ref: fn });
			jsx('demo-fn-host', { onThing: fn, children: undefined });

			expect(warnSpy.mock.calls.map((call) => String(call[0]))).toEqual([
				expect.stringContaining('Skipped a function in <p title>'),
				expect.stringContaining('Skipped a function in <p bool:hidden>'),
				expect.stringContaining('Skipped a function in <p attr:data-a>'),
				expect.stringContaining('Skipped a function in child of <p>'),
				expect.stringContaining('Skipped a function in class value'),
				expect.stringContaining('Skipped a function in <i style>'),
			]);
		} finally {
			resetRuntimeWarningsForTests();
			setDevWarningsEnabled(undefined);
			warnSpy.mockRestore();
		}
	});

	test('jsxDEV warns once per native tag about className, and not for a custom element', async () => {
		const [{ renderToString }, { jsxDEV: jsx, resetRuntimeWarningsForTests, setDevWarningsEnabled }] =
			await Promise.all([loadServerRender(), loadJsxDevRuntime()]);
		const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

		resetRuntimeWarningsForTests();
		setDevWarningsEnabled(true);

		try {
			expect(renderToString(jsx('div', { className: 'card', id: 'a' }))).toBe('<div id="a"></div>');
			expect(warnSpy).toHaveBeenCalledTimes(1);
			expect(String(warnSpy.mock.calls[0]?.[0])).toContain('Skipped className on <div>');
			jsx('div', { className: 'other' });
			expect(warnSpy).toHaveBeenCalledTimes(1);
			jsx('span', { className: 'card' });
			expect(warnSpy).toHaveBeenCalledTimes(2);
			expect(String(warnSpy.mock.calls[1]?.[0])).toContain('Skipped className on <span>');
			jsx('demo-card', { className: 'card' });
			expect(warnSpy).toHaveBeenCalledTimes(2);
		} finally {
			resetRuntimeWarningsForTests();
			setDevWarningsEnabled(undefined);
			warnSpy.mockRestore();
		}
	});

	test('jsx returns a renderer-agnostic template result for intrinsic elements', async () => {
		const [{ jsx }] = await Promise.all([loadJsxRuntime()]);
		const result = jsx('div', {
			class: 'counter',
			children: 'Hello JSX',
		});

		expectTemplateResultLike(result);
		expect(Array.from(result.strings)).toEqual(['<div', '>', '</div>']);
		expect(result.parts).toEqual([{ kind: 'attr', name: 'class', type: 'attribute' }, { type: 'child' }]);
		expect(result.values).toEqual(['counter', 'Hello JSX']);
	});

	test('jsxs preserves sibling child order as positional template values', async () => {
		const [{ jsxs }] = await Promise.all([loadJsxRuntime()]);
		const result = jsxs('section', {
			children: ['Hello ', jsxs('strong', { children: ['Radiant'] }), '!'],
		});

		expectTemplateResultLike(result);
		expect(Array.from(result.strings)).toEqual(['<section>', '', '', '</section>']);
		expect(result.values).toHaveLength(3);
		expect(result.values[0]).toBe('Hello ');
		expect(result.values[2]).toBe('!');
		expectTemplateResultLike(result.values[1]);
		expect(Array.from(result.values[1].strings)).toEqual(['<strong>', '</strong>']);
		expect(result.values[1].values).toEqual(['Radiant']);
	});

	test('jsx keeps iterable children grouped as a single child binding', async () => {
		const [{ jsx, isKeyedJsxValue }] = await Promise.all([loadJsxRuntime()]);
		const result = jsx('ul', {
			children: ['alpha', 'beta'].map((value) => jsx('li', { children: value, key: value })),
		});

		expectTemplateResultLike(result);
		expect(Array.from(result.strings)).toEqual(['<ul>', '</ul>']);
		expect(result.values).toHaveLength(1);
		expect(Array.isArray(result.values[0])).toBe(true);
		expect((result.values[0] as unknown[]).every((value) => isKeyedJsxValue(value))).toBe(true);
	});

	test('jsx preserves singleton iterables as iterable child bindings', async () => {
		const [{ jsx }] = await Promise.all([loadJsxRuntime()]);
		const result = jsx('ul', {
			children: ['alpha'].map((value) => jsx('li', { children: value })),
		});

		expectTemplateResultLike(result);
		expect(Array.from(result.strings)).toEqual(['<ul>', '</ul>']);
		expect(result.values).toHaveLength(1);
		expect(Array.isArray(result.values[0])).toBe(true);
		expect(result.values[0] as unknown[]).toHaveLength(1);
	});

	test('jsx keeps a singleton iterable inside a fragment as a list', async () => {
		const [{ Fragment, jsx }] = await Promise.all([loadJsxRuntime()]);

		expect(jsx(Fragment, { children: ['alpha'] })).toEqual(['alpha']);
		expect(jsx(Fragment, { children: ['alpha', 'beta'] })).toEqual(['alpha', 'beta']);
	});

	test('jsx drops true children the same way SSR does', async () => {
		const [{ jsx }] = await Promise.all([loadJsxRuntime()]);
		const result = jsx('div', {
			children: ['prefix', true, 'suffix'],
		});

		expectTemplateResultLike(result);
		expect(result.values).toEqual([['prefix', true, 'suffix']]);
	});

	test('function components receive props and children', async () => {
		const [{ jsx, jsxs }] = await Promise.all([loadJsxRuntime()]);

		const Card = ({
			title,
			children,
		}: {
			title: string;
			children: import('../src/jsx-runtime.ts').JsxRenderable;
		}) =>
			jsxs('article', {
				class: 'card',
				children: [jsx('h2', { children: title }), children],
			});

		const result = jsx(Card, { title: 'Overview', children: jsx('p', { children: 'Body copy' }) });

		expectTemplateResultLike(result);
		expect(Array.from(result.strings)).toEqual(['<article', '>', '', '</article>']);
		expect(result.parts).toEqual([
			{ kind: 'attr', name: 'class', type: 'attribute' },
			{ type: 'child' },
			{ type: 'child' },
		]);
		expect(result.values[0]).toBe('card');
		expectTemplateResultLike(result.values[1]);
		expectTemplateResultLike(result.values[2]);
	});

	test('function component props can be passed through and rendered by children', async () => {
		const [{ jsx, jsxs }] = await Promise.all([loadJsxRuntime()]);

		const Label = ({ text }: { text: string }) => jsx('span', { class: 'label', children: text });
		const Field = ({ label, value }: { label: string; value: string }) =>
			jsxs('label', {
				class: 'field',
				children: [jsx(Label, { text: label }), jsx('strong', { children: value })],
			});
		const SummaryCard = ({ title, value }: { title: string; value: string }) =>
			jsx('section', {
				children: jsx(Field, {
					label: title,
					value,
				}),
			});

		const result = jsx(SummaryCard, { title: 'Status', value: 'Ready' });

		expectTemplateResultLike(result);
		expect(Array.from(result.strings)).toEqual(['<section>', '</section>']);
		expectTemplateResultLike(result.values[0]);
		expect(Array.from(result.values[0].strings)).toEqual(['<label', '>', '', '</label>']);
		expect(result.values[0].values[0]).toBe('field');
		expectTemplateResultLike(result.values[0].values[1]);
		expectTemplateResultLike(result.values[0].values[2]);
	});

	test('classes merges strings, arrays, objects, and numbers like clsx', async () => {
		const [{ jsx }] = await Promise.all([loadJsxRuntime()]);
		const result = jsx('div', {
			class: 'panel',
			classes: ['stack', false, 'wide', 'surface', { active: true, muted: false }, ['nested', 2, 0], true],
			children: 'Ready',
		});

		expectTemplateResultLike(result);
		expect(Array.from(result.strings)).toEqual(['<div', '>', '</div>']);
		expect(result.parts).toEqual([{ kind: 'attr', name: 'class', type: 'attribute' }, { type: 'child' }]);
		expect(result.values).toEqual(['panel stack wide surface active nested 2 0', 'Ready']);
	});

	test.each(['click', 'change', 'toggle'])('on:%s encodes an event binding, whatever the event', async (name) => {
		const [{ jsx }] = await Promise.all([loadJsxRuntime()]);
		const handler = vi.fn();
		const result = jsx('button', {
			[`on:${name}`]: handler,
			children: 'Save',
		});

		expectTemplateResultLike(result);
		expect(Array.from(result.strings)).toEqual(['<button', '>', '</button>']);
		expect(result.parts[0]).toEqual({ kind: 'event', name, type: 'attribute' });
		expect(result.values).toEqual([handler, 'Save']);
	});

	test('on-native:event always encodes a direct event listener binding', async () => {
		const [{ jsx }] = await Promise.all([loadJsxRuntime()]);
		const handleClick = vi.fn();
		const result = jsx('button', {
			'on-native:click': handleClick,
			children: 'Increment',
		});

		expectTemplateResultLike(result);
		expect(Array.from(result.strings)).toEqual(['<button', '>', '</button>']);
		expect(result.parts[0]).toEqual({ kind: 'native-event', name: 'click', type: 'attribute' });
		expect(result.values).toEqual([handleClick, 'Increment']);
	});

	test('prop:name encodes a property binding without stringifying the value', async () => {
		const [{ jsx }] = await Promise.all([loadJsxRuntime()]);
		const payload = { value: 1 };
		const result = jsx('property-receiver', {
			'prop:payload': payload,
		});

		expectTemplateResultLike(result);
		expect(Array.from(result.strings)).toEqual(['<property-receiver', '></property-receiver>']);
		expect(result.parts).toEqual([{ kind: 'prop', name: 'payload', type: 'attribute' }]);
		expect(result.values).toEqual([payload]);
	});

	test('custom elements default non-allowlisted props to property bindings', async () => {
		const [{ jsx }] = await Promise.all([loadJsxRuntime()]);
		const items = [{ id: 1 }];
		const result = jsx('property-receiver', {
			items,
			id: 'receiver',
		});

		expectTemplateResultLike(result);
		expect(Array.from(result.strings)).toEqual(['<property-receiver', '', '></property-receiver>']);
		expect(result.parts).toEqual([
			{ kind: 'prop', name: 'items', type: 'attribute' },
			{ kind: 'attr', name: 'id', type: 'attribute' },
		]);
		expect(result.values).toEqual([items, 'receiver']);
	});

	test('attr:name encodes an explicit attribute binding with the stripped name', async () => {
		const [{ jsx }] = await Promise.all([loadJsxRuntime()]);
		const result = jsx('property-receiver', {
			'attr:value': 'draft',
		});

		expectTemplateResultLike(result);
		expect(Array.from(result.strings)).toEqual(['<property-receiver', '></property-receiver>']);
		expect(result.parts).toEqual([{ kind: 'attr', name: 'value', type: 'attribute' }]);
		expect(result.values).toEqual(['draft']);
	});

	test('native intrinsic elements keep unprefixed props as attribute bindings', async () => {
		const [{ jsx }] = await Promise.all([loadJsxRuntime()]);
		const result = jsx('button', {
			type: 'button',
			children: 'Save',
		});

		expectTemplateResultLike(result);
		expect(Array.from(result.strings)).toEqual(['<button', '>', '</button>']);
		expect(result.parts).toEqual([{ kind: 'attr', name: 'type', type: 'attribute' }, { type: 'child' }]);
		expect(result.values).toEqual(['button', 'Save']);
	});

	test('boolean, data, and aria bindings resolve to the expected binding kinds', async () => {
		const [{ jsx }] = await Promise.all([loadJsxRuntime()]);
		const result = jsx('button', {
			hidden: true,
			data: { tid: 'counter' },
			aria: { label: 'Decrement' },
			children: '-',
		});

		expectTemplateResultLike(result);
		expect(Array.from(result.strings)).toEqual(['<button', '', '', '>', '</button>']);
		expect(result.parts).toEqual([
			{ kind: 'bool', name: 'hidden', type: 'attribute' },
			{ kind: 'attr', name: 'data-tid', type: 'attribute' },
			{ kind: 'attr', name: 'aria-label', type: 'attribute' },
			{ type: 'child' },
		]);
		expect(result.values).toEqual([true, 'counter', 'Decrement', '-']);
	});

	test('jsxDEV delegates to the same template semantics', async () => {
		const [{ jsx }] = await Promise.all([loadJsxRuntime()]);
		const [{ jsxDEV }] = await Promise.all([loadJsxDevRuntime()]);
		const runtimeResult = jsx('div', { children: 'Dev runtime' });
		const devResult = jsxDEV('div', { children: 'Dev runtime' });

		expectTemplateResultLike(runtimeResult);
		expectTemplateResultLike(devResult);
		expect(Array.from(devResult.strings)).toEqual(Array.from(runtimeResult.strings));
		expect(devResult.values).toEqual(runtimeResult.values);
	});

	test('jsx third-arg key matches props key for automatic runtime emit', async () => {
		const [{ jsx, isKeyedJsxValue }] = await Promise.all([loadJsxRuntime()]);
		const fromProps = jsx('li', { children: 'alpha', key: 'a' });
		const fromArg = jsx('li', { children: 'alpha' }, 'a');

		expect(isKeyedJsxValue(fromProps)).toBe(true);
		expect(isKeyedJsxValue(fromArg)).toBe(true);
		if (isKeyedJsxValue(fromProps) && isKeyedJsxValue(fromArg)) {
			expect(fromArg.key).toBe(fromProps.key);
		}
	});

	test('an element created while another reads its props or lazy children keeps both sets of values', async () => {
		const { jsx, jsxs } = await loadJsxRuntime();
		const inner = () => jsx('b', { class: 'inner', id: 'inner', title: 'inner', children: 'x' });
		const lazyProps = {
			class: 'outer',
			get title() {
				inner();
				return 'from getter';
			},
			id: 'outer',
			children: null,
		};
		const fromGetter = jsx('p', lazyProps);
		const fromIterable = jsxs('p', {
			class: 'outer',
			id: 'outer',
			children: (function* () {
				yield inner();
				yield 'text';
			})(),
		});

		expectTemplateResultLike(fromGetter);
		expectTemplateResultLike(fromIterable);
		expect(fromGetter.values).toEqual(['outer', 'from getter', 'outer', null]);
		expect(fromIterable.values).toEqual(['outer', 'outer', inner(), 'text']);
	});

	test('an element created after a prop getter threw has only its own values', async () => {
		const { jsx } = await loadJsxRuntime();
		const failing = {
			class: 'left over',
			get title(): string {
				throw new Error('no title');
			},
		};

		expect(() => jsx('p', failing)).toThrow('no title');
		const next = jsx('p', { id: 'next', children: null });

		expectTemplateResultLike(next);
		expect(next.values).toEqual(['next', null]);
	});
});
