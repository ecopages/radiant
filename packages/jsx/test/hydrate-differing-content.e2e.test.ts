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
