import { state } from '@ecopages/signals';
import { describe, expect, test } from 'vitest';
import { createRoot, MapItems } from '../src/index.ts';
import { jsx, jsxs, toTemplateResultLike } from '../src/jsx-runtime.ts';
import { renderToString } from '../src/server.ts';
import { getCompiledTemplate } from '../src/dom-render/template-compiler.ts';

describe('transported text-content templates', () => {
	test.each(['textarea', 'title', 'style'] as const)(
		'%s keeps static text before and between child slots on mount and update',
		(tagName) => {
			const view = (first: string, second: string) =>
				toTemplateResultLike({
					rootLocalName: tagName,
					strings: [`<${tagName}>Before `, ' and ', ` after</${tagName}>`],
					values: [first, second],
				});
			const container = document.createElement('div');
			const root = createRoot(container);

			root.render(view('one', 'two'));
			const element = container.querySelector(tagName)!;

			expect(element.textContent).toBe('Before one and two after');
			if (element instanceof HTMLTextAreaElement) expect(element.value).toBe('Before one and two after');

			root.render(view('three', 'four'));
			expect(element.textContent).toBe('Before three and four after');
			expect(container.innerHTML).not.toContain('radiant-jsx-child');
		},
	);

	test('decodes static entities in textarea before writing a dynamic value', () => {
		const container = document.createElement('div');
		const root = createRoot(container);
		const view = (value: string) =>
			toTemplateResultLike({
				rootLocalName: 'textarea',
				strings: ['<textarea>Hello &amp; ', '</textarea>'],
				values: [value],
			});

		root.render(view('Ada'));

		const textarea = container.querySelector('textarea')!;
		expect(textarea.value).toBe('Hello & Ada');

		root.render(view('Grace'));
		expect(textarea.value).toBe('Hello & Grace');
	});

	test('hydrates a transported textarea with static text before the slot', () => {
		const view = (value: string) =>
			toTemplateResultLike({
				rootLocalName: 'textarea',
				strings: ['<textarea>Hello ', '</textarea>'],
				values: [value],
			});
		const container = document.createElement('div');
		container.innerHTML = renderToString(view('Ada'), { mode: 'hydrate' });

		createRoot(container).hydrate(view('Ada'));

		const textarea = container.querySelector('textarea')!;
		expect(textarea.value).toBe('Hello Ada');
		expect(container.innerHTML).not.toContain('data-radiant-jsx-bind-');
	});
});

describe('MapItems with shared list sources', () => {
	test('keeps rows and projectors separate for each place that reads the list', () => {
		const rows = state([1, 2]);
		const containerA = document.createElement('div');
		const containerB = document.createElement('div');
		const rootA = createRoot(containerA);
		const rootB = createRoot(containerB);

		rootA.render(
			jsx('ul', {
				children: jsx(MapItems<number>, {
					each: rows,
					children: (item) => jsx('li', { children: `A${item}` }),
				}),
			}),
		);
		rootB.render(
			jsx('ul', {
				children: jsx(MapItems<number>, {
					each: rows,
					children: (item) => jsx('li', { children: `B${item}` }),
				}),
			}),
		);

		expect(containerA.textContent).toBe('A1A2');
		expect(containerB.textContent).toBe('B1B2');

		rows.set([1, 2, 3]);
		expect(containerA.textContent).toBe('A1A2A3');
		expect(containerB.textContent).toBe('B1B2B3');
	});

	test('keeps rows separate for two lists of one source in the same view', () => {
		const rows = state([1, 2]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const view = () =>
			jsxs('div', {
				children: [
					jsx('ul', {
						children: jsx(MapItems<number>, {
							each: rows,
							children: (item) => jsx('li', { children: `A${item}` }),
						}),
					}),
					jsx('ol', {
						children: jsx(MapItems<number>, {
							each: rows,
							children: (item) => jsx('li', { children: `B${item}` }),
						}),
					}),
				],
			});

		root.render(view());
		const first = Array.from(container.querySelectorAll('li'));
		root.render(view());
		rows.set([2, 3]);

		expect(container.querySelector('ul')!.textContent).toBe('A2A3');
		expect(container.querySelector('ol')!.textContent).toBe('B2B3');
		expect(container.querySelector('ul li')).toBe(first[1]);
		expect(container.querySelector('ol li')).toBe(first[3]);
	});

	test('replaces the rows when the place reads another source', () => {
		const left = state([1]);
		const right = state([1]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const view = (each: typeof left, label: string) =>
			jsx('ul', {
				children: jsx(MapItems<number>, {
					each,
					children: (item) => jsx('li', { children: `${label}${item}` }),
				}),
			});

		root.render(view(left, 'L'));
		root.render(view(right, 'R'));
		expect(container.textContent).toBe('R1');

		left.set([1, 2]);
		expect(container.textContent).toBe('R1');
		right.set([1, 2]);
		expect(container.textContent).toBe('R1R2');
	});
});

describe('hydration of an element whose children cannot be lined up', () => {
	test('empties and refills that element alone, keeping it and the rest of the view', () => {
		const em = document.createElement('em');
		em.textContent = 'b';
		const server = jsxs('section', {
			class: 'a',
			children: [
				jsx('h1', { id: 'title', children: 'T' }),
				jsxs('div', {
					id: 'keep',
					children: [
						jsx('b', { children: 'stale' }),
						jsx('i', { children: 'x' }),
						jsx('u', { children: 'y' }),
					],
				}),
			],
		});
		const client = jsxs('section', {
			class: state('a'),
			children: [jsx('h1', { id: 'title', children: 'T' }), jsxs('div', { id: 'keep', children: ['a', em] })],
		});
		const container = document.createElement('div');
		container.innerHTML = renderToString(server, { mode: 'hydrate' });
		const section = container.querySelector('section');
		const title = container.querySelector('#title');
		const keep = container.querySelector('#keep');

		createRoot(container).hydrate(client);

		expect(container.querySelector('section')).toBe(section);
		expect(container.querySelector('#title')).toBe(title);
		expect(container.querySelector('#keep')).toBe(keep);
		expect(keep!.innerHTML).toBe('a<em>b</em>');
	});
});

describe('hydration cleanup for differing server content', () => {
	test('removes shifted markers for an attribute part whose value index is not zero', () => {
		const strings = ['<span>', '</span><input class=', '>'];
		const serverView = () =>
			toTemplateResultLike({
				strings,
				values: [[jsx('b', { class: 'x', children: '1' }), jsx('b', { class: 'y', children: '2' })], 'a'],
			});
		const clientView = () =>
			toTemplateResultLike({
				strings,
				values: [[jsx('b', { class: 'x', children: '1' })], 'a'],
			});
		const container = document.createElement('div');
		container.innerHTML = renderToString(serverView(), { mode: 'hydrate' });

		createRoot(container).hydrate(clientView());

		expect(container.querySelectorAll('b')).toHaveLength(1);
		expect(container.querySelector('input')?.className).toBe('a');
		expect(container.innerHTML).not.toContain('data-radiant-jsx-bind-');
	});

	test('removes unmatched server nodes beside a static sibling in a transported template', () => {
		const strings = ['<div>', '<input class=', '></div>'];
		const serverView = () =>
			toTemplateResultLike({
				strings,
				values: [[jsx('span', { children: 'one' }), jsx('span', { children: 'two' })], 'a'],
			});
		const clientView = () =>
			toTemplateResultLike({
				strings,
				values: [[jsx('span', { children: 'one' })], 'a'],
			});
		const container = document.createElement('div');
		container.innerHTML = renderToString(serverView(), { mode: 'hydrate' });

		createRoot(container).hydrate(clientView());

		expect(container.querySelectorAll('span')).toHaveLength(1);
		expect(container.querySelector('span')?.textContent).toBe('one');
		expect(container.querySelector('input')?.className).toBe('a');
		expect(container.innerHTML).not.toContain('data-radiant-jsx-bind-');
	});

	test('keeps server nodes when static siblings beside a list still match', () => {
		const strings = ['<div>', '<input class=', '></div>'];
		const view = () =>
			toTemplateResultLike({
				strings,
				values: [[jsx('span', { children: 'one' })], 'a'],
			});
		const container = document.createElement('div');
		container.innerHTML = renderToString(view(), { mode: 'hydrate' });
		const span = container.querySelector('span');
		const input = container.querySelector('input');

		createRoot(container).hydrate(view());

		expect(container.querySelector('span')).toBe(span);
		expect(container.querySelector('input')).toBe(input);
		expect(container.innerHTML).not.toContain('data-radiant-jsx-bind-');
	});
});

describe('hydration beside static template text', () => {
	test.each([
		['static elements around slots', ['<div><i></i>', '<b></b> x ', '<u></u></div>']],
		['static text on both sides', ['<div>a <i></i> b ', ' c ', ' d<u></u></div>']],
		['formatted markup', ['<div>\n\t<i></i>\n\t', '\n\t<b></b>\n\t', '\n</div>']],
	])('keeps server elements and updates the right text: %s', (_name, strings) => {
		const view = (first: string, second: string) => toTemplateResultLike({ strings, values: [first, second] });
		const container = document.createElement('div');
		container.innerHTML = renderToString(view('one', 'two'), { mode: 'hydrate' });
		const elements = [...container.querySelectorAll('*')];
		const root = createRoot(container);

		root.hydrate(view('one', 'two'));
		root.render(view('three', 'four'));

		const expected = document.createElement('div');
		expected.innerHTML = renderToString(view('three', 'four'));
		expect([...container.querySelectorAll('*')]).toEqual(elements);
		expect(container.textContent).toBe(expected.textContent);
	});
});

describe('reactive child subscriptions', () => {
	test('throws instead of looping when every apply writes a new value', () => {
		const source = state<unknown>(jsx('p', { children: 'A' }));
		const tag = `audit-cycle-${Math.random().toString(36).slice(2)}`;
		let writes = 0;

		customElements.define(
			tag,
			class extends HTMLElement {
				set count(value: number) {
					writes += 1;
					if (writes < 1000) source.set(jsx(tag, { 'prop:count': value + 1 }));
				}
			},
		);

		const container = document.body.appendChild(document.createElement('div'));
		createRoot(container).render(jsx('section', { children: source }));

		expect(() => source.set(jsx(tag, { 'prop:count': 0 }))).toThrow('never settles');
		expect(writes).toBeLessThan(1000);

		source.set(jsx('p', { children: 'after' }));
		expect(container.innerHTML).toBe('<section><p>after</p></section>');
		container.remove();
	});

	test('drops a queued write when the apply throws, so it cannot replace a later one', () => {
		const source = state<unknown>(jsx('p', { children: 'A' }));
		const tag = `audit-thrower-${Math.random().toString(36).slice(2)}`;

		customElements.define(
			tag,
			class extends HTMLElement {
				set boom(_value: unknown) {
					source.set(jsx('p', { children: 'queued' }));
					throw new Error('boom');
				}
			},
		);

		const container = document.body.appendChild(document.createElement('div'));
		createRoot(container).render(jsx('section', { children: source }));

		expect(() => source.set(jsx(tag, { 'prop:boom': 1 }))).toThrow('boom');
		source.set(jsx('p', { children: 'newest' }));

		expect(container.innerHTML).toBe('<section><p>newest</p></section>');
		container.remove();
	});

	test('applies a synchronous write made while a new value is being mounted', () => {
		let source = state<unknown>(jsx('p', { children: 'A' }));
		const tag = `audit-writer-${Math.random().toString(36).slice(2)}`;

		customElements.define(
			tag,
			class extends HTMLElement {
				connectedCallback() {
					source.set(jsx('p', { children: 'B' }));
				}
			},
		);

		const container = document.body.appendChild(document.createElement('div'));
		const root = createRoot(container);
		root.render(jsx('section', { children: source }));

		source.set(jsx(tag, {}));

		expect(container.innerHTML).toBe('<section><p>B</p></section>');
		container.remove();
	});
});

describe('template shape cache', () => {
	test('stays bounded and recompiles an evicted shape', () => {
		const templateAt = (index: number) =>
			toTemplateResultLike({
				strings: [`<p data-shape-${index}=`, '></p>'],
				values: ['x'],
			});
		const first = getCompiledTemplate(templateAt(0));

		for (let index = 1; index <= 1000; index += 1) {
			getCompiledTemplate(templateAt(index));
		}

		expect(getCompiledTemplate(templateAt(0))).not.toBe(first);
	});
});
