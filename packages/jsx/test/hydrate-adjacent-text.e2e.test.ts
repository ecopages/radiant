import { state, type State } from '@ecopages/signals';
import { describe, expect, test } from 'vitest';
import { createRoot } from '../src/index.ts';
import { jsx, jsxs } from '../src/jsx-runtime.ts';
import { renderToString } from '../src/server.ts';
import type { JsxRenderable } from '../src/types/index.ts';

type Children = (signal: State<JsxRenderable>) => JsxRenderable[];

const bold = () => jsx('b', { class: 'x', children: 'bold' });

const shapes: [name: string, children: Children, text: (signal: string) => string][] = [
	['two texts before a signal', (s) => ['a', 'b', s], (s) => `ab${s}`],
	['a sentence with two values', (s) => ['Hello ', 'Ada', ', ', s, '!'], (s) => `Hello Ada, ${s}!`],
	['texts on both sides of a signal', (s) => ['a', 'b', s, 'c', 'd'], (s) => `ab${s}cd`],
	['texts across a nested list', (s) => ['a', ['b', 'c'], 'd', s], (s) => `abcd${s}`],
	['texts before an element', (s) => ['a', ['b', 'c'], bold(), s], (s) => `abcbold${s}`],
	['an empty text before an element', (s) => ['', bold(), s], (s) => `bold${s}`],
	['an empty text before a signal', (s) => ['', s, 'a'], (s) => `${s}a`],
	['nothing before a signal', (s) => [null, s, bold()], (s) => `${s}bold`],
	['an empty text between texts', (s) => ['a', '', 'b', s], (s) => `ab${s}`],
];

function hydrate(view: (signal: State<JsxRenderable>) => JsxRenderable) {
	const container = document.createElement('div');
	container.innerHTML = renderToString(view(state<JsxRenderable>('one')), { mode: 'hydrate' });
	const serverElements = [...container.querySelectorAll('*')];
	const signal = state<JsxRenderable>('one');
	createRoot(container).hydrate(view(signal));
	return { container, serverElements, signal };
}

describe('hydrating text children the browser parsed into one text node', () => {
	test.each(shapes)('%s, in an element', (_name, children, text) => {
		const { container, serverElements, signal } = hydrate((s) => jsxs('p', { class: 'k', children: children(s) }));

		expect(container.textContent).toBe(text('one'));
		expect([...container.querySelectorAll('*')]).toEqual(serverElements);

		signal.set('two');
		expect(container.textContent).toBe(text('two'));
	});

	test.each(shapes)('%s, at the root', (_name, children, text) => {
		const { container, serverElements, signal } = hydrate((s) => [...children(s), jsx('i', { class: 'end' })]);

		expect(container.textContent).toBe(text('one'));
		expect([...container.querySelectorAll('*')]).toEqual(serverElements);

		signal.set('two');
		expect(container.textContent).toBe(text('two'));
	});
});

test('a signal that holds another signal follows both after hydration', () => {
	const view = (outer: State<JsxRenderable>) => jsxs('p', { class: 'k', children: ['a', outer] });
	const container = document.createElement('div');
	container.innerHTML = renderToString(view(state<JsxRenderable>(state(bold()))), { mode: 'hydrate' });
	const serverBold = container.querySelector('b');
	const inner = state<JsxRenderable>(bold());
	const outer = state<JsxRenderable>(inner);
	createRoot(container).hydrate(view(outer));

	expect(container.innerHTML).toBe('<p class="k">a<b class="x">bold</b></p>');
	expect(container.querySelector('b')).toBe(serverBold);
	inner.set('inner');
	expect(container.textContent).toBe('ainner');
	outer.set('outer');
	expect(container.textContent).toBe('aouter');
});
