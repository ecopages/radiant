import { state } from '@ecopages/signals';
import { afterEach, describe, expect, test } from 'vitest';
import { createRoot, type JsxRenderable } from '../src/index.ts';
import { jsx, jsxs } from '../src/jsx-runtime.ts';
import { renderToString } from '../src/server.ts';

const PLAIN = 'adopted-plain-test';
const APPENDING = 'adopted-appending-test';
const PREPENDING = 'adopted-prepending-test';
const MOVING = 'adopted-moving-test';

let connected = 0;
let disconnected = 0;

class PlainElement extends HTMLElement {
	connectedCallback(): void {
		connected += 1;
	}
	disconnectedCallback(): void {
		disconnected += 1;
	}
}

customElements.define(PLAIN, PlainElement);
customElements.define(
	APPENDING,
	class extends HTMLElement {
		connectedCallback(): void {
			if (this.querySelector('output')) return;
			this.append(document.createElement('output'), document.createElement('output'));
		}
	},
);
customElements.define(
	PREPENDING,
	class extends HTMLElement {
		connectedCallback(): void {
			if (!this.querySelector('output')) this.prepend(document.createElement('output'));
		}
	},
);
/** Defines an element that adds `node` once it is connected, before the child at `index`. */
function defineAdding(tag: string, index: number, createNode: () => Node): string {
	customElements.define(
		tag,
		class extends HTMLElement {
			private isDone = false;
			connectedCallback(): void {
				if (this.isDone) return;
				this.isDone = true;
				this.insertBefore(createNode(), this.childNodes[index] ?? null);
			}
		},
	);
	return tag;
}

const ownParagraph = () => {
	const node = document.createElement('p');
	node.className = 'own';
	node.append('own');
	return node;
};
const PARAGRAPH_FIRST = defineAdding('adopted-paragraph-first-test', 0, ownParagraph);
const PARAGRAPH_SECOND = defineAdding('adopted-paragraph-second-test', 1, ownParagraph);
const PARAGRAPH_LAST = defineAdding('adopted-paragraph-last-test', 9, ownParagraph);
const TEXT_FIRST = defineAdding('adopted-text-first-test', 0, () => new Text('own'));
const TEXT_LAST = defineAdding('adopted-text-last-test', 9, () => new Text('own'));

customElements.define(
	MOVING,
	class extends HTMLElement {
		connectedCallback(): void {
			this.append(this.firstElementChild!);
		}
	},
);

/** The fields of the tests, in an element that updates. */
const fields = (title = 'before') =>
	jsxs('p', { title, children: [jsx('input', { name: 'text' }), jsx('input', { name: 'file', type: 'file' })] });
const label = (text = 'Name') => jsx('label', { children: text });
const rows = (...names: string[]) => names.map((name) => jsx('label', { children: name }, name));
const note = () => jsx('p', { children: 'note' });
const keyed = () =>
	jsx('p', { children: [jsx('input', { name: 'text' }), jsx('input', { name: 'file', type: 'file' })] }, 'k');
const host = (tag: string, children: JsxRenderable[]) => (children.length > 0 ? jsxs(tag, { children }) : jsx(tag, {}));
const page = (child: JsxRenderable) => jsxs('main', { children: [jsx('i', { title: 'x' }), child] });

describe('a nested custom element with DOM children', () => {
	afterEach(() => document.body.replaceChildren());

	/** Renders `server`, types, chooses a file, then hydrates `client` over it. */
	function hydrate(tag: string, server: JsxRenderable, client: JsxRenderable) {
		const container = document.createElement('div');
		document.body.append(container);
		container.innerHTML = renderToString(page(server), { mode: 'hydrate' });
		const element = container.querySelector(tag)!;
		const text = container.querySelector<HTMLInputElement>('[name="text"]')!;
		const file = container.querySelector<HTMLInputElement>('[name="file"]')!;
		const chosen = new DataTransfer();
		chosen.items.add(new File(['x'], 'early.txt'));
		file.files = chosen.files;
		text.value = 'typed';
		text.focus();
		connected = 0;
		disconnected = 0;
		const root = createRoot(container);
		root.hydrate(page(client));

		return {
			container,
			element,
			render: (next: JsxRenderable) => root.render(page(next)),
			expectKept() {
				expect(container.querySelector(tag)).toBe(element);
				expect(container.querySelector('[name="text"]')).toBe(text);
				expect(container.querySelectorAll('[name="text"]')).toHaveLength(1);
				expect(container.querySelector('[name="file"]')).toBe(file);
				expect(document.activeElement).toBe(text);
				expect(text.value).toBe('typed');
				expect(file.files).toHaveLength(1);
				expect([connected, disconnected]).toEqual([0, 0]);
			},
		};
	}

	test.each<[string, (title?: string) => JsxRenderable[]]>([
		['one child', (title) => [fields(title)]],
		['two children', (title) => [label(), fields(title)]],
		['an empty slot before an element', (title) => [null, fields(title)]],
		['an empty slot after an element', (title) => [fields(title), false]],
		['a list', (title) => [[label('a'), label('b')], fields(title)]],
		['a list as its last child', (title) => [fields(title), [label('a'), label('b')]]],
		['text before an element', (title) => ['Name', fields(title)]],
		['text around an element', (title) => ['Your ', 'name', fields(title), '!']],
		[
			'keyed children',
			(title) => [jsx('label', { children: 'Name' }, 'a'), jsx('div', { children: fields(title) }, 'b')],
		],
	])('keeps its fields with %s, and updates them later', (_name, children) => {
		const { container, element, expectKept, render } = hydrate(
			PLAIN,
			host(PLAIN, children()),
			host(PLAIN, children()),
		);
		const nodes = [...element.children];
		const text = element.textContent;
		expectKept();
		expect(container.innerHTML).not.toContain('data-radiant-jsx-bind-');

		render(host(PLAIN, children('after')));
		expectKept();
		expect([...element.children]).toEqual(nodes);
		expect(element.textContent).toBe(text);
		expect(element.querySelector('p')!.title).toBe('after');
	});

	test('takes the text of the client beside a field', () => {
		const { element, expectKept } = hydrate(PLAIN, host(PLAIN, ['Name', fields()]), host(PLAIN, ['Nom', fields()]));
		expectKept();
		expect(element.textContent).toBe('Nom');
	});

	test('fills an empty slot later, in its place', () => {
		const { element, expectKept, render } = hydrate(
			PLAIN,
			host(PLAIN, [null, fields()]),
			host(PLAIN, [null, fields()]),
		);
		render(host(PLAIN, [label(), fields()]));
		expectKept();
		expect([...element.children].map(({ localName }) => localName)).toEqual(['label', 'p']);
	});

	test('gives a new child when its key changes later', () => {
		const view = (key: string) => host(PLAIN, [label(), jsx('div', { children: fields() }, key)]);
		const { element, expectKept, render } = hydrate(PLAIN, view('ada'), view('ada'));
		const chat = element.querySelector('div');
		expectKept();
		render(view('grace'));
		expect(element.querySelector('div')).not.toBe(chat);
		expect(element.children).toHaveLength(2);
	});

	test.each<[string, JsxRenderable[]]>([
		['one child', [fields()]],
		['two children', [label(), fields()]],
		['an empty slot', [null, fields()]],
	])('leaves what the element added after %s', (_name, children) => {
		const { element, expectKept, render } = hydrate(
			APPENDING,
			host(APPENDING, children),
			host(APPENDING, children),
		);
		const added = [...element.querySelectorAll('output')];
		expect(added).toHaveLength(2);
		expectKept();
		render(host(APPENDING, [...children.slice(0, -1), fields('after')]));
		expectKept();
		expect([...element.querySelectorAll('output')]).toEqual(added);
		expect(element.lastElementChild).toBe(added[1]);
	});

	test('leaves what the element put before its children', () => {
		const view = (title?: string) => host(PREPENDING, ['Name', label(), fields(title)]);
		const { element, expectKept, render } = hydrate(PREPENDING, view(), view());
		const added = element.querySelector('output')!;
		expectKept();
		render(view('after'));
		expectKept();
		expect(element.firstChild).toBe(added);
		expect(element.querySelector('p')!.title).toBe('after');
	});

	test('keeps a field in a signal that is its only child', () => {
		const child = state<JsxRenderable>(fields());
		const { element, expectKept } = hydrate(PLAIN, host(PLAIN, [child]), host(PLAIN, [child]));
		expectKept();
		child.set(fields('after'));
		expectKept();
		expect(element.querySelector('p')!.title).toBe('after');
	});

	test.each<[string, string, JsxRenderable[], JsxRenderable[]]>([
		['another element', PLAIN, [jsx('b', {}), fields()], [label(), fields()]],
		['an element the client does not have', PLAIN, [label(), fields()], [null, fields()]],
		['an element the client does not have, at the end', PLAIN, [fields(), label()], [fields(), null]],
		['fewer elements', PLAIN, [null, fields()], [label(), fields()]],
		['a child the element moved past another', MOVING, [label(), fields()], [label(), fields()]],
		['an own node of the same tag before its child', PARAGRAPH_FIRST, [fields()], [fields()]],
		['an own node of the same tag before a child with a key', PARAGRAPH_FIRST, [keyed()], [keyed()]],
		['an own node of the same tag between its children', PARAGRAPH_SECOND, [note(), fields()], [note(), fields()]],
		['an own node of the same tag after its child', PARAGRAPH_LAST, [label(), fields()], [label(), fields()]],
		['an own text before its text', TEXT_FIRST, ['Name', fields()], ['Name', fields()]],
		['an own text after its text', TEXT_LAST, [fields(), 'Hi ', 'Ada'], [fields(), 'Hi ', 'Bo']],
		['a longer list without keys', PLAIN, [fields(), [note(), note(), note()]], [fields(), [note(), note()]]],
		['a longer list of other elements', PLAIN, [fields(), [note(), label()]], [fields(), [note()]]],
		['an own node after a list', APPENDING, [[label(), fields()]], [[label(), fields()]]],
		['a child where the client has no slot', PLAIN, [fields()], []],
		['a longer list', PLAIN, [fields(), rows('a', 'b')], [fields(), rows('a')]],
		['a shorter list', PLAIN, [fields(), rows('a')], [fields(), rows('a', 'b')]],
		['an extra element where the client has an empty slot', APPENDING, [fields(), null], [fields(), null]],
	])('is made anew when the page has %s', (_name, tag, server, client) => {
		const { container, element } = hydrate(tag, host(tag, server), host(tag, client));
		const fresh = document.createElement('div');
		document.body.append(fresh);
		createRoot(fresh).render(page(host(tag, client)));
		expect(container.querySelector(tag)).not.toBe(element);
		expect(container.querySelectorAll('[name="text"]')).toHaveLength(
			fresh.querySelectorAll('[name="text"]').length,
		);
		expect(container.innerHTML.replace(/<!--.*?-->/g, '')).toBe(fresh.innerHTML.replace(/<!--.*?-->/g, ''));
	});

	test('follows signals beside a field', () => {
		const name = state<JsxRenderable>('Ada');
		const icon = state<JsxRenderable>(jsx('b', { children: '1' }));
		const view = host(PLAIN, ['Hi ', name, fields(), [icon]]);
		const { element, expectKept } = hydrate(PLAIN, view, view);
		expectKept();
		name.set('Grace');
		icon.set(null);
		expectKept();
		expect(element.textContent).toBe('Hi Grace');
		icon.set(jsx('i', { children: '2' }));
		expect(element.textContent).toBe('Hi Grace2');
	});
});
