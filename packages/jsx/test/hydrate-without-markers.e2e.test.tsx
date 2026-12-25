import { state } from '@ecopages/signals';
import { afterEach, describe, expect, test } from 'vitest';
import { createRoot, type JsxRenderable } from '../src/index.ts';
import { Fragment, jsx, jsxs } from '../src/jsx-runtime.ts';
import { renderToString } from '../src/server.ts';

const FIELDS = 'markerless-fields-test';

customElements.define(FIELDS, class extends HTMLElement {});

const fields = () =>
	jsxs(FIELDS, {
		children: [
			jsx('label', { children: 'Name' }),
			jsx('input', { name: 'text' }),
			jsx('input', { name: 'file', type: 'file' }),
		],
	});
const main = (...children: JsxRenderable[]) => jsxs('main', { children });
const withoutComments = (html: string) => html.replace(/<!--.*?-->/g, '');

describe('hydrating a view that has no binding of its own', () => {
	afterEach(() => document.body.replaceChildren());

	function mount(html: string): HTMLElement {
		const container = document.createElement('div');
		document.body.append(container);
		container.innerHTML = html;
		return container;
	}

	test.each<[string, () => JsxRenderable]>([
		['an element around a custom element', () => main(fields())],
		['a custom element as the whole view', fields],
		['a fragment', () => jsxs(Fragment, { children: [jsx('h1', { children: 'Title' }), fields()] })],
		['text of several parts', () => main(jsxs('p', { children: ['Hello ', 'Ada'] }), fields())],
		['a signal', () => main(jsx('p', { children: state('Ada') }), fields())],
		['a signal beside other nodes', () => main(state('Ada'), fields())],
	])('keeps typed text, files and focus in %s', (_name, view) => {
		const container = mount(renderToString(view(), { mode: 'hydrate' }));
		const element = container.querySelector(FIELDS)!;
		const [text, file] = container.querySelectorAll('input');
		const chosen = new DataTransfer();
		chosen.items.add(new File(['x'], 'early.txt'));
		file!.files = chosen.files;
		text!.value = 'typed';
		text!.focus();
		const content = container.textContent;

		const root = createRoot(container);
		for (const pass of ['hydrate', 'render'] as const) {
			root[pass](view());
			expect(container.querySelector(FIELDS)).toBe(element);
			expect([...container.querySelectorAll('input')]).toEqual([text, file]);
			expect(document.activeElement).toBe(text);
			expect(text!.value).toBe('typed');
			expect(file!.files).toHaveLength(1);
			expect(container.textContent).toBe(content);
		}
	});

	test('keeps a field without attributes in a view without custom elements', () => {
		const view = () => main(jsx('p', { children: jsx('textarea', {}) }));
		const container = mount(renderToString(view(), { mode: 'hydrate' }));
		const field = container.querySelector('textarea')!;
		field.value = 'typed';
		createRoot(container).hydrate(view());
		expect(container.querySelector('textarea')).toBe(field);
		expect(field.value).toBe('typed');
	});

	test('drops an attribute the next view does not have when it hydrates the same target again', () => {
		const container = mount('');
		const view = (props: object) => jsxs(Fragment, { children: [jsx('p', { ...props, children: 'x' })] });
		const root = createRoot(container);
		root.render(view({ title: 'old' }));
		root.hydrate(view({}));
		expect(withoutComments(container.innerHTML)).toBe('<p>x</p>');
	});

	test('keeps an element whose content has its own client root, with the attributes it set', () => {
		const container = mount('<main><div></div></main>');
		const island = container.querySelector('div')!;
		createRoot(island).render(jsx('p', { class: 'own', children: 'own' }));
		island.className = 'ready';
		createRoot(container).hydrate(main(jsx('div', {})));
		expect(container.querySelector('div')).toBe(island);
		expect(island.outerHTML.replace(/<!--.*?-->/g, '')).toBe('<div class="ready"><p class="own">own</p></div>');
	});

	test('follows a signal after it hydrated', () => {
		const name = state('Ada');
		const view = () => main('Hello ', name, fields());
		const container = mount(renderToString(view(), { mode: 'hydrate' }));
		createRoot(container).hydrate(view());
		name.set('Grace');
		expect(container.textContent).toBe('Hello GraceName');
	});

	test.each<[string, string, () => JsxRenderable]>([
		['an empty container', '', () => main(fields())],
		['an empty container and an empty view', '', () => main()],
		['another root', '<section>old</section>', () => main('new')],
		['another text', '<main>old</main>', () => main('new')],
		['a node too many before the root', '<aside>old</aside><main>new</main>', () => main('new')],
		['a node too many after the root', '<main>new</main><aside>old</aside>', () => main('new')],
		[
			'a node too many in the root',
			'<main><aside>old</aside><p>new</p></main>',
			() => main(jsx('p', { children: 'new' })),
		],
		[
			'a shorter fragment',
			'<p>1</p>',
			() => jsxs(Fragment, { children: [jsx('p', { children: '1' }), jsx('p', { children: '2' })] }),
		],
		['a longer fragment', '<p>1</p><p>2</p>', () => jsxs(Fragment, { children: [jsx('p', { children: '1' })] })],
		[
			'attributes the server did not write',
			'<main><b>x</b></main>',
			() => main(jsx('b', { title: 'new', children: 'x' })),
		],
		['a placeholder with a class', '<div class="spinner">Loading</div>', () => jsx('div', { children: fields() })],
		['a hidden placeholder', '<div hidden aria-busy="true"></div>', () => jsx('div', { children: fields() })],
		[
			'a placeholder with a nested element',
			'<div><p class="bar">Loading</p></div>',
			() => jsx('div', { children: jsx('p', { children: 'Ready' }) }),
		],
		[
			'a placeholder in a fragment',
			'<p class="bar">1</p>',
			() => jsxs(Fragment, { children: [jsx('p', { children: '1' })] }),
		],
		[
			'a custom element that has no children on the client',
			`<${FIELDS}><p>old</p></${FIELDS}>`,
			() => jsx(FIELDS, {}),
		],
		['text in place of an element', 'old', () => main('new')],
	])('shows the content of the client over %s', (_name, html, view) => {
		const container = mount(html);
		const fresh = mount('');
		createRoot(fresh).render(view());
		const root = createRoot(container);
		root.hydrate(view());
		expect(withoutComments(container.innerHTML)).toBe(withoutComments(fresh.innerHTML));
		root.render(main('later'));
		expect(withoutComments(container.innerHTML)).toBe('<main>later</main>');
	});
});
