import { state, type State } from '@ecopages/signals';
import { beforeEach, describe, expect, test } from 'vitest';
import { createRoot, MapItems } from '../src/index.ts';
import { jsx, jsxs } from '../src/jsx-runtime.ts';
import { renderToString } from '../src/ssr/server-render.ts';
import type { JsxRenderable } from '../src/types/index.ts';

type Item = { id: string; title: string };
type Rows = State<Item[]>;
type View = (list: Rows, other: Rows, tailClass: State<string>) => JsxRenderable;

const items = (ids: string): Item[] => Array.from(ids, (id) => ({ id, title: id.toUpperCase() }));
const rows = (each: Rows, cls = 'row') =>
	jsx(MapItems<Item>, {
		each,
		children: (item: Item) => jsx('li', { class: cls, key: item.id, children: item.title }),
	});

/**
 * Each shape takes the list under test, a second fixed list and a bound class for the trailing row.
 *
 * @remarks Every `ol` binds a class, so the server HTML carries a marker even when the list is empty: a page with
 * no marker at all is rendered on the client instead of hydrated.
 */
const shapes: { name: string; view: View; head: string[]; other: string[]; tail: string[] }[] = [
	{
		name: 'the only child of its parent',
		view: (list) => jsx('ol', { class: 'list', children: rows(list) }),
		head: [],
		other: [],
		tail: [],
	},
	{
		name: 'between static rows',
		view: (list, _other, tailClass) =>
			jsx('ol', {
				class: 'list',
				children: [
					jsx('li', { children: 'head' }),
					rows(list),
					jsx('li', { class: tailClass, children: 'tail' }),
				],
			}),
		head: ['head'],
		other: [],
		tail: ['tail'],
	},
	{
		name: 'beside another reactive list',
		view: (list, other, tailClass) =>
			jsx('ol', {
				class: 'list',
				children: [rows(list), rows(other, 'other'), jsx('li', { class: tailClass, children: 'tail' })],
			}),
		head: [],
		other: ['X', 'Y'],
		tail: ['tail'],
	},
];

const snapshots: [server: string, client: string, label: string][] = [
	['abc', 'ac', 'fewer rows than the server'],
	['ac', 'abc', 'more rows than the server'],
	['abc', '', 'no rows where the server had some'],
	['', 'ab', 'rows where the server had none'],
];

/** Puts `html` in a fresh container in the document and returns it. */
function serverContainer(html: string): HTMLDivElement {
	const container = document.createElement('div');
	container.innerHTML = html;
	document.body.append(container);
	return container;
}

const texts = (container: Element) => Array.from(container.querySelectorAll('li'), (item) => item.textContent);
const markerCount = (container: Element) =>
	Array.from(container.querySelectorAll('*')).filter((element) =>
		element.getAttributeNames().some((name) => name.startsWith('data-radiant-jsx-bind-')),
	).length;
const commentCount = (container: Element) => {
	const walker = document.createTreeWalker(container, NodeFilter.SHOW_COMMENT);
	let count = 0;
	while (walker.nextNode()) count += 1;
	return count;
};

describe('hydrating a reactive list whose client snapshot differs from the server', () => {
	beforeEach(() => {
		document.body.innerHTML = '';
	});

	for (const { name, view, head, other, tail } of shapes) {
		for (const [server, client, label] of snapshots) {
			test(`${name}, with ${label}, shows the client rows and keeps its siblings`, () => {
				const container = serverContainer(
					renderToString(view(state(items(server)), state(items('xy')), state('server')), {
						mode: 'hydrate',
					}),
				);
				const list = container.querySelector('ol');
				const headRow = head.length > 0 ? container.querySelector('li') : null;
				const tailRow = tail.length > 0 ? container.querySelector('li:last-child') : null;
				const clientRows = state(items(client));
				const tailClass = state('client');

				createRoot(container).hydrate(view(clientRows, state(items('xy')), tailClass));

				expect(texts(container)).toEqual([...head, ...Array.from(client.toUpperCase()), ...other, ...tail]);
				expect(container.querySelector('ol')).toBe(list);
				expect(head.length > 0 ? container.querySelector('li') : null).toBe(headRow);
				expect(tail.length > 0 ? container.querySelector('li:last-child') : null).toBe(tailRow);
				expect(container.querySelectorAll('li.client')).toHaveLength(tail.length);
				expect(markerCount(container)).toBe(0);
				expect(commentCount(container)).toBe(0);

				clientRows.set(items('zw'));
				tailClass.set('updated');

				expect(texts(container)).toEqual([...head, 'Z', 'W', ...other, ...tail]);
				expect(container.querySelectorAll('li.updated')).toHaveLength(tail.length);
			});
		}
	}

	test.each([shapes[0]!, shapes[1]!])(
		'$name: a list that matches the server keeps each server row, through a reorder that keeps some of them',
		({ view }) => {
			const container = serverContainer(
				renderToString(view(state(items('abc')), state(items('')), state('s')), { mode: 'hydrate' }),
			);
			const [a, b, c] = Array.from(container.querySelectorAll('li.row'));
			const list = state(items('abc'));

			createRoot(container).hydrate(view(list, state(items('')), state('s')));

			const hydrated = Array.from(container.querySelectorAll('li.row'));
			expect(hydrated[0]).toBe(a);
			expect(hydrated[1]).toBe(b);
			expect(hydrated[2]).toBe(c);

			const [itemA, , itemC] = list.get();
			list.set([itemC!, itemA!]);

			const reordered = Array.from(container.querySelectorAll('li.row'));
			expect(reordered).toHaveLength(2);
			expect(reordered[0]).toBe(c);
			expect(reordered[1]).toBe(a);
		},
	);

	test('a reactive child among the children of a fragment root hydrates with its siblings', () => {
		const view = (list: Rows) => [
			jsx('h2', { children: 'title' }),
			rows(list),
			jsx('p', { class: 'end', children: 'end' }),
		];
		const container = serverContainer(renderToString(view(state(items('abc'))), { mode: 'hydrate' }));
		const title = container.querySelector('h2');
		const end = container.querySelector('p');
		const list = state(items('a'));

		createRoot(container).hydrate(view(list));

		expect(container.querySelector('h2')).toBe(title);
		expect(container.querySelector('p')).toBe(end);

		list.set(items('ab'));

		expect(Array.from(container.children, (element) => element.textContent)).toEqual(['title', 'A', 'B', 'end']);
		expect(markerCount(container)).toBe(0);
	});
});

describe('hydrating reactive children that share their parent', () => {
	beforeEach(() => {
		document.body.innerHTML = '';
	});

	test('a list slot beside other slots counts the range comments of its reactive items', () => {
		const view = (name: State<string>) =>
			jsxs('p', {
				class: state('k'),
				children: [jsx('b', { children: 'x' }), ['Hi ', name], jsx('i', { children: 'y' })],
			});
		const container = serverContainer(renderToString(view(state('A')), { mode: 'hydrate' }));
		const bold = container.querySelector('b');
		const italic = container.querySelector('i');
		const name = state('A');

		createRoot(container).hydrate(view(name));

		expect(container.textContent).toBe('xHi Ay');
		expect(container.querySelector('b')).toBe(bold);
		expect(container.querySelector('i')).toBe(italic);
		expect(container.querySelectorAll('i')).toHaveLength(1);
		expect(commentCount(container)).toBe(0);

		name.set('B');

		expect(container.textContent).toBe('xHi By');
	});

	test('reactive items of a plain list each update their own text', () => {
		const view = (first: State<string>, second: State<string>) =>
			jsx('p', { class: state('k'), children: ['a', first, 'b', second] });
		const container = serverContainer(renderToString(view(state('1'), state('2')), { mode: 'hydrate' }));
		const paragraph = container.querySelector('p')!;
		const serverText = Array.from(paragraph.childNodes).filter((node) => node instanceof Text);
		const first = state('1');
		const second = state('2');

		createRoot(container).hydrate(view(first, second));

		expect(container.querySelector('p')).toBe(paragraph);
		const hydratedText = Array.from(paragraph.childNodes).filter(
			(node) => node instanceof Text && node.data !== '',
		);
		expect(hydratedText).toHaveLength(serverText.length);
		hydratedText.forEach((node, index) => expect(node).toBe(serverText[index]));
		expect(container.textContent).toBe('a1b2');
		expect(commentCount(container)).toBe(0);

		first.set('3');
		second.set('4');

		expect(container.textContent).toBe('a3b4');
		expect(serverText[1]?.data).toBe('3');
		expect(serverText[3]?.data).toBe('4');
	});

	test('a reactive list of reactive items keeps its inner ranges apart from its own', () => {
		const view = (outer: State<State<string>[]>) =>
			jsx('p', { class: state('k'), children: ['Sum: ', outer, '!'] });
		const container = serverContainer(renderToString(view(state([state('a'), state('b')])), { mode: 'hydrate' }));
		const paragraph = container.querySelector('p')!;
		const serverB = Array.from(paragraph.childNodes).find((node) => node instanceof Text && node.data === 'b');
		const second = state('b');
		const outer = state([state('a'), second]);

		createRoot(container).hydrate(view(outer));

		expect(container.querySelector('p')).toBe(paragraph);
		expect(Array.from(paragraph.childNodes)).toContain(serverB);
		expect(container.textContent).toBe('Sum: ab!');
		expect(commentCount(container)).toBe(0);

		second.set('c');
		expect(container.textContent).toBe('Sum: ac!');
		expect(serverB?.textContent).toBe('c');

		outer.set([state('d')]);
		expect(container.textContent).toBe('Sum: d!');
	});

	test('an only-child slot drops range comments the server put around it', () => {
		const view = (count: State<string>) => jsx('p', { class: 'k', children: count });
		const html = renderToString(view(state('15')), { mode: 'hydrate' }).replace('>15<', '><!--[-->15<!--]--><');
		const container = serverContainer(html);
		const paragraph = container.querySelector('p');
		const count = state('15');

		createRoot(container).hydrate(view(count));

		expect(container.querySelector('p')).toBe(paragraph);
		expect(paragraph?.innerHTML).toBe('15');

		count.set('16');

		expect(paragraph?.innerHTML).toBe('16');
	});
});

describe('reactive range comments in hydrate HTML', () => {
	test('a reactive child that is its element only content needs none', () => {
		expect(renderToString(jsx('p', { children: state('15') }), { mode: 'hydrate' })).toBe('<p>15</p>');
	});

	test('a reactive child beside other nodes is wrapped, and so is an empty one', () => {
		expect(renderToString(jsx('p', { children: ['Count: ', state('15')] }), { mode: 'hydrate' })).toBe(
			'<p>Count: <!--[-->15<!--]--></p>',
		);
		expect(renderToString(jsx('p', { children: ['a', state(null), 'b'] }), { mode: 'hydrate' })).toBe(
			'<p>a<!--[--><!--]-->b</p>',
		);
	});

	test('plain mode and text-content elements never get them', () => {
		expect(renderToString(jsx('p', { children: ['Count: ', state('15')] }), { mode: 'plain' })).toBe(
			'<p>Count: 15</p>',
		);
		expect(renderToString(jsx('title', { children: ['Page ', state('1')] }), { mode: 'hydrate' })).toBe(
			'<title>Page 1</title>',
		);
	});

	test('the rows inside a reactive range take marker indexes from their own namespace', () => {
		const html = renderToString(
			jsx('ol', { children: [rows(state(items('ab'))), jsx('li', { class: 'tail', children: 'tail' })] }),
			{ mode: 'hydrate' },
		);

		expect(html).toBe(
			'<ol><!--[--><li data-radiant-jsx-bind-0="attr:class" class="row">A</li><li data-radiant-jsx-bind-1="attr:class" class="row">B</li><!--]--><li data-radiant-jsx-bind-0="attr:class" class="tail">tail</li></ol>',
		);
	});
});
