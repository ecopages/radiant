/** @jsxImportSource ../src */
import { computed, state } from '@ecopages/signals';
import { describe, expect, test } from 'vitest';
import { createRoot } from '../src/client.ts';
import type { JsxRenderable } from '../src/index.ts';
import { renderToString } from '../src/server.ts';

function mount(view: JsxRenderable) {
	const container = document.createElement('div');
	document.body.append(container);
	const root = createRoot(container);
	root.render(view);
	return { container, render: (next: JsxRenderable) => root.render(next) };
}

const row = (id: string, text = id) => (
	<li key={id} data-id={id}>
		{text}
	</li>
);

describe('list items that are one plain element', () => {
	test('need no marker nodes around them', () => {
		const { container } = mount(<ul>{['a', 'b'].map((id) => row(id))}</ul>);
		const list = container.querySelector('ul')!;

		expect([...list.childNodes].filter((node) => node instanceof Element)).toHaveLength(2);
		expect(list.querySelector('li')!.nextSibling).toBe(list.querySelectorAll('li')[1]);
	});

	test('keep their place when their content changes shape and back', () => {
		const view = (middle: JsxRenderable) => <ul>{[row('a'), middle, row('c')]}</ul>;
		const { container, render } = mount(view(<li key="m">element</li>));
		const [first, , last] = container.querySelectorAll('li');

		render(view(<b key="m">bold</b>));
		expect(container.querySelector('ul')!.innerHTML).toBe(
			'<li data-id="a">a</li><b>bold</b><li data-id="c">c</li>',
		);

		render(view(<li key="m">again</li>));
		expect(container.textContent).toBe('aagainc');
		expect(container.querySelector('li')).toBe(first);
		expect(container.querySelectorAll('li')[2]).toBe(last);
	});

	test('move, disappear and return in the right order next to one that changed shape', () => {
		const view = (ids: string[], bold = '') => (
			<ul>{ids.map((id) => (id === bold ? <b key={id}>{id}</b> : row(id)))}</ul>
		);
		const { container, render } = mount(view(['a', 'b', 'c', 'd']));
		const order = () => [...container.querySelector('ul')!.children].map((element) => element.textContent).join('');
		const kept = container.querySelector('[data-id=d]');

		render(view(['a', 'b', 'c', 'd'], 'b'));
		render(view(['d', 'b', 'a'], 'b'));
		expect(order()).toBe('dba');
		expect(container.querySelector('[data-id=d]')).toBe(kept);
		render(view(['c', 'a', 'b', 'd']));
		expect(order()).toBe('cabd');
		render(view([]));
		expect(order()).toBe('');
	});

	test.each(['keyed', 'by position'])('stay where other code moved them, and return to their place, %s', (mode) => {
		const view = (ids: string[], title: string, bold = '') => (
			<ul>
				{ids.map((id) => {
					const key = mode === 'keyed' ? id : undefined;
					return id === bold ? (
						<b key={key}>{id}</b>
					) : (
						<li key={key} data-id={id} title={title}>
							{id}
						</li>
					);
				})}
			</ul>
		);
		const { container, render } = mount(view(['a', 'b', 'c'], 'one'));
		const list = container.querySelector('ul')!;
		const moved = container.querySelector<HTMLElement>('[data-id=b]')!;
		const placeholder = document.createComment('');
		moved.replaceWith(placeholder);
		document.body.append(moved);

		render(view(['a', 'b', 'c', 'd'], 'two'));
		expect(moved.parentNode).toBe(document.body);
		expect(moved.title).toBe('two');
		expect(list.textContent).toBe('acd');

		placeholder.replaceWith(moved);
		render(view(['a', 'b', 'c', 'd'], 'three'));
		expect(list.textContent).toBe('abcd');

		document.body.append(moved);
		render(view(['a', 'b', 'c', 'd'], 'four', 'b'));
		expect(list.textContent).toBe('abcd');
		moved.remove();
	});

	test('leave the page with their item when other code moved them', () => {
		const view = (ids: string[]) => <ul>{ids.map((id) => row(id))}</ul>;
		const { container, render } = mount(view(['a', 'b', 'c']));
		const moved = container.querySelector('[data-id=b]')!;
		document.body.append(moved);

		render(view(['c', 'a']));

		expect(moved.isConnected).toBe(false);
		expect(container.textContent).toBe('ca');
	});

	test('without keys, change shape and shrink by position', () => {
		const view = (tags: string[]) => <ul>{tags.map((tag) => (tag === 'li' ? <li>li</li> : <b>b</b>))}</ul>;
		const { container, render } = mount(view(['li', 'li', 'li']));

		render(view(['li', 'b', 'li', 'b']));
		expect(container.querySelector('ul')!.innerHTML).toBe('<li>li</li><b>b</b><li>li</li><b>b</b>');
		render(view(['b']));
		expect(container.querySelector('ul')!.innerHTML).toBe('<b>b</b>');
	});

	test('hydrated and new items sort together', () => {
		const ids = state(['a', 'b', 'c']);
		const view = () => <ul>{computed(() => ids.get().map((id) => row(id)))}</ul>;
		const container = document.createElement('div');
		container.innerHTML = renderToString(view(), { mode: 'hydrate' });
		const server = container.querySelector('[data-id=b]');
		createRoot(container).hydrate(view());

		ids.set(['d', 'c', 'b', 'e', 'a']);

		expect(container.textContent).toBe('dcbea');
		expect(container.querySelector('[data-id=b]')).toBe(server);
	});
});

describe('a custom element as a list item', () => {
	test('leaves its place marked, so the list still renders around it after it moves itself', () => {
		const view = (ids: string[]) => (
			<div class="list">
				{ids.map((id) => (
					<plain-list-popup key={id}>{id}</plain-list-popup>
				))}
			</div>
		);
		const { container, render } = mount(view(['a', 'b', 'c']));
		const popup = container.querySelectorAll('plain-list-popup')[1]!;
		document.body.append(popup);

		render(view(['a', 'b', 'c', 'd']));

		expect(container.textContent).toBe('acd');
		expect(popup.parentNode).toBe(document.body);
		popup.remove();
	});
});

describe('a signal child that shows text', () => {
	test('switches between text, an element, a list and nothing', () => {
		const value = state<JsxRenderable>('one');
		const { container } = mount(<p>{value}</p>);
		const html = () => container.querySelector('p')!.innerHTML;
		const seen: string[] = [];

		for (const next of ['two', 3, '', 'two', <b>bold</b>, 'two', null, 'two', [<i>x</i>, 'y'], 'two', false, 0]) {
			value.set(next);
			seen.push(html());
		}

		expect(seen).toEqual(['two', '3', '', 'two', '<b>bold</b>', 'two', '', 'two', '<i>x</i>y', 'two', '', '0']);
	});

	test('patches the text the server rendered', () => {
		const value = state('server');
		const view = () => <p class="note">{value}</p>;
		const container = document.createElement('div');
		container.innerHTML = renderToString(view(), { mode: 'hydrate' });
		const paragraph = container.querySelector('p');
		createRoot(container).hydrate(view());

		value.set('client');
		value.set('again');

		expect(container.querySelector('p')).toBe(paragraph);
		expect(container.textContent).toBe('again');
	});
});

describe('a new item whose element renders the same list again as it connects', () => {
	test.each(['keyed', 'by position'])('is in the list once, %s', (mode) => {
		const ids = state<string[]>(['a']);
		const connected = state(false);
		const tag = `list-rerender-${mode === 'keyed' ? 'keyed' : 'position'}`;
		customElements.define(
			tag,
			class extends HTMLElement {
				connectedCallback() {
					connected.set(true);
				}
			},
		);
		const Tag = tag as 'span';
		const list = computed(() => {
			const ready = String(connected.get());
			return ids.get().map((id) => (
				<li key={mode === 'keyed' ? id : undefined} data-ready={ready}>
					{id === 'b' ? <Tag>{id}</Tag> : <i>{id}</i>}
				</li>
			));
		});
		const { container } = mount(<ul>{list}</ul>);
		const seen: (string | null)[] = [];

		for (const next of [['a', 'b'], ['a'], ['a', 'c'], []]) {
			connected.set(false);
			ids.set(next);
			seen.push(container.textContent);
		}

		expect(seen).toEqual(['ab', 'a', 'ac', '']);
	});
});

test('a node other code puts between items by position does not make them move', () => {
	const view = () => (
		<ul>
			{['a', 'b'].map(() => (
				<li>
					<input />
				</li>
			))}
		</ul>
	);
	const { container, render } = mount(view());
	const input = container.querySelector('input')!;
	container.querySelector('li')!.after(document.createElement('hr'));
	input.focus();
	let blurs = 0;
	input.addEventListener('blur', () => (blurs += 1));

	render(view());

	expect(blurs).toBe(0);
	expect(document.activeElement).toBe(input);
});
