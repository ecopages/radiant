import { state, type State } from '@ecopages/signals';
import { beforeEach, describe, expect, test } from 'vitest';
import { createRoot, MapItems } from '../src/index.ts';
import { jsx } from '../src/jsx-runtime.ts';
import { renderToString } from '../src/ssr/server-render.ts';
import type { JsxRenderable } from '../src/types/index.ts';

type Item = { id: string; title: string };
type Rows = State<Item[]>;

const items = (ids: string): Item[] => Array.from(ids, (id) => ({ id, title: id.toUpperCase() }));
const rows = (each: Rows, cls = 'row') =>
	jsx(MapItems<Item>, {
		each,
		children: (item: Item) => jsx('li', { class: cls, key: item.id, children: item.title }),
	});

/** Each shape takes the list under test, a second fixed list and a bound class for the trailing row. */
const shapes: Record<string, (list: Rows, other: Rows, tailClass: State<string>) => JsxRenderable> = {
	'the only child of its parent': (list) => jsx('ol', { children: rows(list) }),
	'between static rows': (list, _other, tailClass) =>
		jsx('ol', {
			children: [jsx('li', { children: 'head' }), rows(list), jsx('li', { class: tailClass, children: 'tail' })],
		}),
	'beside another reactive list': (list, other, tailClass) =>
		jsx('ol', {
			children: [rows(list), rows(other, 'other'), jsx('li', { class: tailClass, children: 'tail' })],
		}),
};

const snapshots: [server: string, client: string, label: string][] = [
	['abc', 'ac', 'fewer rows than the server'],
	['ac', 'abc', 'more rows than the server'],
	['abc', '', 'no rows where the server had some'],
	['', 'ab', 'rows where the server had none'],
];

function hydrateFromServer(view: (list: Rows, other: Rows, tailClass: State<string>) => JsxRenderable, server: string, client: string) {
	const html = renderToString(view(state(items(server)), state(items('xy')), state('server')), { mode: 'hydrate' });
	const container = document.createElement('div');
	container.innerHTML = html;
	document.body.append(container);
	const list = state(items(client));
	const tailClass = state('client');
	createRoot(container).hydrate(view(list, state(items('xy')), tailClass));
	return { container, list, tailClass };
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

	for (const [shapeName, view] of Object.entries(shapes)) {
		for (const [server, client, label] of snapshots) {
			test(`${shapeName}, with ${label}, shows the client rows and keeps its siblings`, () => {
				const { container, list, tailClass } = hydrateFromServer(view, server, client);
				const head = shapeName === 'between static rows' ? ['head'] : [];
				const other = shapeName === 'beside another reactive list' ? ['X', 'Y'] : [];
				const tail = shapeName === 'the only child of its parent' ? [] : ['tail'];

				expect(texts(container)).toEqual([...head, ...Array.from(client.toUpperCase()), ...other, ...tail]);
				expect(markerCount(container)).toBe(0);
				expect(commentCount(container)).toBe(0);

				list.set(items('zw'));
				tailClass.set('updated');

				expect(texts(container)).toEqual([...head, 'Z', 'W', ...other, ...tail]);
				expect(container.querySelectorAll('li.updated')).toHaveLength(tail.length);
			});
		}
	}

	test('a list that matches the server keeps the server rows', () => {
		const html = renderToString(shapes['between static rows']!(state(items("abc")), state(items("")), state("s")), {
			mode: 'hydrate',
		});
		const container = document.createElement('div');
		container.innerHTML = html;
		document.body.append(container);
		const serverRows = Array.from(container.querySelectorAll('li.row'));

		createRoot(container).hydrate(shapes['between static rows']!(state(items("abc")), state(items("")), state("s")));

		expect(Array.from(container.querySelectorAll('li.row'))).toEqual(serverRows);
	});

	test('a reactive child among the children of a fragment root hydrates with its siblings', () => {
		const view = (list: Rows) => [jsx('h2', { children: 'title' }), rows(list), jsx('p', { class: 'end', children: 'end' })];
		const container = document.createElement('div');
		container.innerHTML = renderToString(view(state(items('abc'))), { mode: 'hydrate' });
		document.body.append(container);
		const list = state(items('a'));

		createRoot(container).hydrate(view(list));
		list.set(items('ab'));

		expect(Array.from(container.children, (element) => element.textContent)).toEqual(['title', 'A', 'B', 'end']);
		expect(markerCount(container)).toBe(0);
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
