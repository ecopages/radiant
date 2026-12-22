import { state, type State } from '@ecopages/signals';
import { describe, expect, test } from 'vitest';
import { createRoot } from '../src/index.ts';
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

	test('is the only one whose children are rendered again', () => {
		const view = (first: JsxRenderable) => jsxs('div', { class: 'k', children: [paragraph([first, 'a']), bold()] });
		const { container, serverElements } = hydrate(view(bold('1')), view(null));
		const [box, changed, , kept] = serverElements;

		expect(container.textContent).toBe('ax');
		expect([...container.querySelectorAll('*')]).toEqual([box, changed, kept]);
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
