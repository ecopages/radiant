import { state, type State } from '@ecopages/signals';
import { describe, expect, test } from 'vitest';
import { createRoot, MapItems, unsafeHtml } from '../src/index.ts';
import { jsx, jsxs } from '../src/jsx-runtime.ts';
import { renderToString } from '../src/server.ts';
import type { JsxRenderable } from '../src/types/index.ts';

const bold = (text = 'x') => jsx('b', { children: text });
const paragraph = (children: JsxRenderable[]) => jsxs('p', { class: 'k', children });
const signalOf = (value: JsxRenderable) => state<JsxRenderable>(value);

function hydrate(server: JsxRenderable, client: JsxRenderable) {
	const container = document.createElement('div');
	container.innerHTML = renderToString(server, { mode: 'hydrate' });
	const serverElements = [...container.querySelectorAll('*')];
	const root = createRoot(container);
	root.hydrate(client);
	return { container, root, serverElements };
}

describe('a signal the server rendered where the client has nothing', () => {
	test.each([
		['false', false],
		['null', null],
		['an empty text', ''],
	])('is removed for %s, and a later signal keeps its place', (_name, nothing) => {
		const last = signalOf('1');
		const view = (condition: JsxRenderable, signal: State<JsxRenderable>) =>
			paragraph(['Hi ', condition, bold(), signal]);
		const { container, root } = hydrate(view(signalOf('Ann'), signalOf('1')), view(nothing, last));

		expect(container.textContent).toBe('Hi x1');
		last.set('2');
		expect(container.textContent).toBe('Hi x2');
		root.render(view(nothing, last));
		expect(container.textContent).toBe('Hi x2');
	});

	test.each<[string, JsxRenderable[], JsxRenderable[], string]>([
		['as the last child', ['a', signalOf('b')], ['a', null], 'a'],
		['between texts', ['a', 'c', signalOf('b'), 'd'], ['a', 'c', null, 'd'], 'acd'],
		['holding a list', [signalOf([bold('1'), bold('2')]), bold()], [null, bold()], 'x'],
		['in a nested list', ['a', [signalOf('b')], bold()], ['a', [null], bold()], 'ax'],
	])('is removed %s', (_name, server, client, text) => {
		expect(hydrate(paragraph(server), paragraph(client)).container.textContent).toBe(text);
	});

	test('is kept when it is the next child, which the client has as a static element', () => {
		const { container, serverElements } = hydrate(paragraph([5, '', signalOf(bold())]), paragraph([5, '', bold()]));

		expect(container.textContent).toBe('5x');
		expect([...container.querySelectorAll('*')]).toEqual(serverElements);
	});
});

describe('a signal that holds text on the client', () => {
	test.each<[string, JsxRenderable]>([
		['nothing', null],
		['an empty text', ''],
		['an element', bold()],
	])('shows it when the server rendered %s', (_name, server) => {
		for (const before of [[], ['Hi ']] as JsxRenderable[][]) {
			const signal = signalOf('Bob');
			const { container } = hydrate(paragraph([...before, signalOf(server)]), paragraph([...before, signal]));

			expect(container.textContent).toBe(`${before.join('')}Bob`);
			signal.set('Eve');
			expect(container.textContent).toBe(`${before.join('')}Eve`);
		}
	});
});

test('a text beside elements at the root shows the client value', () => {
	const { container, serverElements } = hydrate(['a', bold()], ['z', bold()]);

	expect(container.textContent).toBe('zx');
	expect([...container.querySelectorAll('*')]).toEqual(serverElements);
});

describe('an element whose server nodes are not those of its children', () => {
	test.each<[string, JsxRenderable[], JsxRenderable[], string]>([
		['an element where the client has nothing', [bold('1'), bold('2')], [null, bold('2')], '<b>2</b>'],
		['nothing where the client has an element', [null, 'a'], [bold('1'), 'a'], '<b>1</b>a'],
		['another element', ['a', jsx('i', { children: '1' })], ['a', bold('1')], 'a<b>1</b>'],
		['a longer list', [[bold('1'), bold('2')], 'a'], [[bold('1')], 'a'], '<b>1</b>a'],
		[
			'a signal before a value and a list',
			[signalOf('b'), 5, signalOf(['c', bold()])],
			[null, 5, signalOf(['c', bold()])],
			'5c<b>x</b>',
		],
	])('shows the client content when the server rendered %s', (_name, server, client, html) => {
		const { container, root } = hydrate(paragraph(server), paragraph(client));
		const shown = () => container.innerHTML.replace(/<!--.*?-->/g, '');

		expect(shown()).toBe(`<p class="k">${html}</p>`);
		root.render(paragraph(client));
		expect(shown()).toBe(`<p class="k">${html}</p>`);
	});

	test.each<[string, JsxRenderable[], JsxRenderable[]]>([
		['an element before it is gone', [bold('1')], [null]],
		['a signal before it is gone', [signalOf('1')], [null]],
		['an element before it is new', [null], [bold('1')]],
		['a list before it is shorter', [[bold('1'), bold('2')]], [[bold('1')]]],
		['a list before it is longer', [[bold('1')]], [[bold('1'), bold('2')]]],
		['a signal before it is a static element', [signalOf(bold('1')), null], [bold('1'), 'new']],
	])('keeps an input, its focus and its text when %s', (_name, server, client) => {
		for (const wrap of [paragraph, (children: JsxRenderable[]) => children]) {
			const view = (children: JsxRenderable[]) =>
				wrap([...children, jsx('input', { class: 'q' }), signalOf('end')]);
			const container = document.createElement('div');
			document.body.append(container);
			container.innerHTML = renderToString(view(server), { mode: 'hydrate' });
			const input = container.querySelector('input')!;
			input.value = 'typed';
			input.focus();
			createRoot(container).hydrate(view(client));

			const expected = document.createElement('div');
			createRoot(expected).render(view(client));
			expect(container.textContent).toBe(expected.textContent);
			expect(container.querySelector('input')).toBe(input);
			expect(document.activeElement).toBe(input);
			expect(input.value).toBe('typed');
			container.remove();
		}
	});

	test('keeps the siblings of an element that is another element on the client', () => {
		for (const wrap of [paragraph, (children: JsxRenderable[]) => children]) {
			const { container, serverElements } = hydrate(
				wrap([jsx('i', { class: 'q', children: '1' }), bold()]),
				wrap([jsx('u', { class: 'q', children: '2' }), bold()]),
			);

			expect(container.textContent).toBe('2x');
			expect(container.querySelector('i')).toBeNull();
			expect(container.querySelector('b')).toBe(serverElements.at(-1));
		}
	});

	test('keeps its elements when only a text differs', () => {
		const signal = signalOf('1');
		const { container, serverElements } = hydrate(
			paragraph(['Hi ', 'Ann', bold(), signalOf('1')]),
			paragraph(['Hi ', 'Bo', bold(), signal]),
		);

		expect([...container.querySelectorAll('*')]).toEqual(serverElements);
		signal.set('2');
		expect(container.textContent).toBe('Hi Box2');
	});
});

test('a signal that holds true shows nothing where the server rendered a text', () => {
	expect(hydrate(paragraph(['a', signalOf('b')]), paragraph(['a', signalOf(true)])).container.textContent).toBe('a');
});

test('a root text is shown where the server rendered an empty signal', () => {
	const { container } = hydrate([signalOf(null), 'a', bold()], ['c', 'a', bold()]);
	expect(container.textContent).toBe('cax');
});

describe('content that is not one element', () => {
	const markup = () => unsafeHtml('c<i>r</i>');
	const script = () => jsx('script', { children: '1' });
	const asIs = (children: JsxRenderable[]): JsxRenderable => children;
	const asList = (children: JsxRenderable[]) => paragraph([children]);

	const expectClientContent = (server: JsxRenderable, client: JsxRenderable) => {
		const { container, root } = hydrate(server, client);
		const expected = document.createElement('div');
		createRoot(expected).render(client);
		const visible = (element: Element) => element.innerHTML.replace(/<!--.*?-->/g, '');

		expect(visible(container)).toBe(visible(expected));
		root.render(client);
		expect(visible(container)).toBe(visible(expected));
	};

	test.each<[string, () => JsxRenderable[]]>([
		['markup after a text', () => ['a', markup(), bold()]],
		['only markup', () => [markup(), markup()]],
		['a signal with markup before a text', () => [signalOf(unsafeHtml('<i>1</i>')), 'a', markup()]],
		['a script after an element', () => [bold(), script()]],
		['a script before an element', () => [script(), bold()]],
	])('stays when the server rendered the same: %s', (_name, children) => {
		for (const wrap of [asIs, asList, paragraph]) expectClientContent(wrap(children()), wrap(children()));
	});

	test.each<[string, () => JsxRenderable]>([
		['markup', markup],
		['a script', script],
	])('stays when a sibling comes or goes: %s', (_name, content) => {
		for (const wrap of [asIs, asList, paragraph]) {
			const view = (first: JsxRenderable) => wrap([first, content(), bold()]);
			expectClientContent(view(bold('1')), view(null));
			expectClientContent(view(null), view(bold('1')));
		}
	});
});

test('rows are not repeated when an element before them is gone', () => {
	const view = (first: JsxRenderable) =>
		paragraph([
			first,
			jsx(MapItems, {
				each: state<readonly unknown[]>(['0', '1']),
				children: (row: unknown) => bold(String(row)),
			}),
		]);

	expect(hydrate(view(bold('ban')), view(null)).container.textContent).toBe('01');
	expect(
		hydrate(paragraph(['a', signalOf([bold('0'), bold('1')])]), paragraph([null, signalOf([bold('0'), bold('1')])]))
			.container.textContent,
	).toBe('01');
});

test('a signal that is all its element holds keeps its nodes inside a list', () => {
	const view = () => paragraph([[signalOf(bold())]]);
	const { container, serverElements } = hydrate(view(), view());

	expect([...container.querySelectorAll('*')]).toEqual(serverElements);
});

test('a text replaces all the nodes of a signal at the root', () => {
	const { container } = hydrate([signalOf(['a', bold('1')]), paragraph(['z'])], ['q', paragraph(['z'])]);

	expect(container.textContent).toBe('qz');
});

test('a root element that is another element on the client is replaced', () => {
	const { container } = hydrate(paragraph(['a']), jsx('div', { class: 'k', children: 'b' }));

	expect(container.querySelector('p')).toBeNull();
	expect(container.querySelector('div')?.textContent).toBe('b');
});

test('several texts replace one element', () => {
	const view = (first: JsxRenderable[]) => paragraph([...first, signalOf(null), 'y', 0]);

	expect(hydrate(view([bold(), null]), view([5, ''])).container.textContent).toBe('5y0');
});

test.each<[string, () => JsxRenderable[], () => JsxRenderable[]]>([
	[
		'a script after one element less',
		() => [bold('1'), bold('2'), jsx('script', { children: '1' })],
		() => [bold('1'), jsx('script', { children: '1' })],
	],
	[
		'an element that moves behind markup',
		() => [bold(), unsafeHtml('<i>1</i>')],
		() => [unsafeHtml('<i>1</i>'), bold()],
	],
	['markup in place of a text', () => ['b', bold()], () => [unsafeHtml('<i>1</i>'), bold()]],
	[
		'a text after markup that ends in text',
		() => [unsafeHtml('<i>1</i>c'), 'a', bold()],
		() => [unsafeHtml('<i>1</i>c'), 'a'],
	],
	['a signal that holds markup', () => [signalOf(null), bold()], () => [signalOf(unsafeHtml('<i>1</i>')), bold()]],
])('the client content is shown when the counts add up: %s', (_name, server, client) => {
	const content = (element: Element) => element.innerHTML.replace(/<!--.*?-->/g, '');
	const expected = document.createElement('div');
	createRoot(expected).render([...client(), paragraph(['z'])]);

	expect(content(hydrate([...server(), paragraph(['z'])], [...client(), paragraph(['z'])]).container)).toBe(
		content(expected),
	);
});

test('markup keeps what a script changed in it before hydration', () => {
	const view = () => paragraph([bold(), signalOf(unsafeHtml('<code>a</code>')), [unsafeHtml('<code>b</code>')]]);
	const container = document.createElement('div');
	container.innerHTML = renderToString(view(), { mode: 'hydrate' });
	const code = [...container.querySelectorAll('code')];
	for (const element of code) element.innerHTML = '<i>highlighted</i>';
	createRoot(container).hydrate(view());

	expect([...container.querySelectorAll('code')]).toEqual(code);
	expect(container.querySelectorAll('i')).toHaveLength(2);
});

test('an input keeps its focus when an element with one binding comes before it', () => {
	const view = (first: JsxRenderable) => [first, jsx('input', { class: 'q', id: 'i' }), paragraph(['z'])];
	const { container, serverElements } = hydrate(view(null), view(jsx('p', { class: 'n', children: 'n' })));

	expect(container.innerHTML).not.toContain('data-radiant-jsx-bind');
	expect(container.querySelector('input')).toBe(serverElements[0]);
});
