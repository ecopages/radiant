import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { JsxRenderable, TemplateResultLike } from '../src/index.ts';
import {
	HYDRATE_ADJACENT_FIELDS_HTML,
	HYDRATE_BUTTON_ALPHA_HTML,
	HYDRATE_CARD_ALPHA_HTML,
	HYDRATE_DYNAMIC_LIST_HTML,
	HYDRATE_EMPTY_LIST_HTML,
	HYDRATE_FRAGMENT_HOLE_HTML,
	HYDRATE_FRAGMENT_COUNTER_HTML,
	HYDRATE_GRADIENT_ICON_HTML,
	HYDRATE_ITERABLE_NATIVE_CLICK_HTML,
	HYDRATE_ITERABLE_ROOT_HTML,
	HYDRATE_ITERABLE_ROOT_SINGLE_HTML,
	HYDRATE_KEYED_INPUTS_HTML,
	HYDRATE_METRIC_HTML,
	HYDRATE_NESTED_SVG_ICON_HTML,
	HYDRATE_ROOT_HOLES_HTML,
	HYDRATE_ROOT_LIST_HTML,
	HYDRATE_ROOT_EMPTY_ROWS_HTML,
	PLAIN_BUTTON_ALPHA_HTML,
	TRUE_CHILDREN_HTML,
} from './fixtures/hydrate-html.ts';

async function loadModule<T>(path: string): Promise<T> {
	return import(/* @vite-ignore */ path) as Promise<T>;
}

const loadJsxRuntime = async () => loadModule<typeof import('../src/jsx-runtime.ts')>('../src/jsx-runtime.ts');
const loadJsxModule = async () => loadModule<typeof import('../src/index.ts')>('../src/index.ts');
const loadJsxDevRuntime = async () =>
	loadModule<typeof import('../src/jsx-dev-runtime.ts')>('../src/jsx-dev-runtime.ts');

const booleanPropertyTagName = 'radiant-jsx-boolean-property-element';
const hydrationPropertyTagName = 'radiant-jsx-hydration-property-element';

class BooleanPropertyElement extends HTMLElement {
	enabled = true;
}

customElements.define(booleanPropertyTagName, BooleanPropertyElement);

const lifecycleChildTagName = 'radiant-jsx-lifecycle-child';

class LifecycleChildElement extends HTMLElement {
	static connectedCount = 0;
	static disconnectedCount = 0;

	connectedCallback() {
		LifecycleChildElement.connectedCount += 1;
	}

	disconnectedCallback() {
		LifecycleChildElement.disconnectedCount += 1;
	}

	static resetLifecycleCounts() {
		LifecycleChildElement.connectedCount = 0;
		LifecycleChildElement.disconnectedCount = 0;
	}
}

customElements.define(lifecycleChildTagName, LifecycleChildElement);

const wrappingElementTagName = 'radiant-jsx-wrapping-element';

customElements.define(wrappingElementTagName, class extends HTMLElement {});

const markerlessResetElementTagName = 'radiant-jsx-markerless-reset-element';

customElements.define(markerlessResetElementTagName, class extends HTMLElement {});

class HydrationPropertyElement extends HTMLElement {
	static writes = 0;
	#value: unknown;

	set value(value: unknown) {
		HydrationPropertyElement.writes += 1;
		this.#value = value;
	}

	get value(): unknown {
		return this.#value;
	}
}

customElements.define(hydrationPropertyTagName, HydrationPropertyElement);

describe('Radiant JSX DOM reconciliation behavior', () => {
	beforeEach(() => {
		document.body.innerHTML = '';
	});

	test('rerender patches an existing template instance when the shape is stable', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderCard = (label: string) =>
			jsx('section', {
				children: jsx('button', {
					children: label,
					id: 'action',
				}),
			});

		root.render(renderCard('alpha'));

		const initialSection = container.querySelector('section');
		const initialButton = container.querySelector('button');
		expect(initialButton?.textContent).toBe('alpha');

		root.render(renderCard('beta'));

		const rerenderedSection = container.querySelector('section');
		const rerenderedButton = container.querySelector('button');
		expect(rerenderedButton?.textContent).toBe('beta');
		expect(rerenderedSection).toBe(initialSection);
		expect(rerenderedButton).toBe(initialButton);
	});

	test('keeps an element when undefined attributes are dropped from its template shape', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderSignInButton = (username: string, busy: boolean) =>
			jsx('button', {
				type: 'button',
				disabled: busy || username === '',
				'on:click': busy ? undefined : () => undefined,
				title: username === '' ? 'Enter your username first' : undefined,
				children: busy ? 'Signing in...' : 'Sign in',
			});

		root.render(renderSignInButton('', false));
		const initialButton = container.querySelector('button');

		root.render(renderSignInButton('ada', true));

		const rerenderedButton = container.querySelector('button');
		expect(rerenderedButton).toBe(initialButton);
		expect(rerenderedButton?.hasAttribute('title')).toBe(false);
		expect(rerenderedButton?.disabled).toBe(true);
		expect(rerenderedButton?.textContent).toBe('Signing in...');
	});

	test('reorders keyed iterable children from the automatic-runtime key argument', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderList = (values: string[]) =>
			jsx('ul', {
				children: values.map((value) => jsx('li', { children: value }, value)),
			});

		root.render(renderList(['alpha', 'beta']));

		const initialItems = Array.from(container.querySelectorAll('li'));
		expect(initialItems.map((item) => item.textContent)).toEqual(['alpha', 'beta']);

		root.render(renderList(['beta', 'alpha']));

		const rerenderedItems = Array.from(container.querySelectorAll('li'));
		expect(rerenderedItems.map((item) => item.textContent)).toEqual(['beta', 'alpha']);
		expect(rerenderedItems[0]).toBe(initialItems[1]);
		expect(rerenderedItems[1]).toBe(initialItems[0]);
	});

	test('reorders keyed iterable children without recreating their DOM nodes', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderList = (values: string[]) =>
			jsx('ul', {
				children: values.map((value) => jsx('li', { children: value, key: value })),
			});

		root.render(renderList(['alpha', 'beta', 'gamma']));

		const initialItems = Array.from(container.querySelectorAll('li'));
		expect(initialItems.map((item) => item.textContent)).toEqual(['alpha', 'beta', 'gamma']);

		root.render(renderList(['gamma', 'alpha', 'beta']));

		const rerenderedItems = Array.from(container.querySelectorAll('li'));
		expect(rerenderedItems.map((item) => item.textContent)).toEqual(['gamma', 'alpha', 'beta']);
		expect(rerenderedItems[0]).toBe(initialItems[2]);
		expect(rerenderedItems[1]).toBe(initialItems[0]);
		expect(rerenderedItems[2]).toBe(initialItems[1]);
	});

	test('reorders unkeyed iterable children by patching positions in place', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderList = (values: string[]) =>
			jsx('ul', {
				children: values.map((value) => jsx('li', { children: value })),
			});

		root.render(renderList(['alpha', 'beta', 'gamma']));

		const initialItems = Array.from(container.querySelectorAll('li'));
		expect(initialItems.map((item) => item.textContent)).toEqual(['alpha', 'beta', 'gamma']);

		root.render(renderList(['gamma', 'alpha', 'beta']));

		const rerenderedItems = Array.from(container.querySelectorAll('li'));
		expect(rerenderedItems.map((item) => item.textContent)).toEqual(['gamma', 'alpha', 'beta']);
		expect(rerenderedItems[0]).toBe(initialItems[0]);
		expect(rerenderedItems[1]).toBe(initialItems[1]);
		expect(rerenderedItems[2]).toBe(initialItems[2]);
	});

	test('keeps nested custom elements connected when a parent rerenders in place', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		document.body.append(container);
		const root = createRoot(container);
		LifecycleChildElement.resetLifecycleCounts();

		const renderParent = (title: string) =>
			jsx('section', {
				children: [
					jsx(lifecycleChildTagName, { children: jsx('span', { children: 'nested' }) }),
					jsx('i', { title, children: 'after' }),
				],
			});

		root.render(renderParent('before'));

		const child = container.querySelector(lifecycleChildTagName);
		expect(child).toBeInstanceOf(LifecycleChildElement);
		expect(LifecycleChildElement.connectedCount).toBe(1);

		LifecycleChildElement.disconnectedCount = 0;
		root.render(renderParent('after'));

		expect(container.querySelector(lifecycleChildTagName)).toBe(child);
		expect(LifecycleChildElement.connectedCount).toBe(1);
		expect(LifecycleChildElement.disconnectedCount).toBe(0);
	});

	test('keeps nested custom elements connected when a parent rerenders after hydration', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		document.body.append(container);
		const root = createRoot(container);
		LifecycleChildElement.resetLifecycleCounts();

		const renderParent = (title: string) =>
			jsx('section', {
				children: [
					jsx(lifecycleChildTagName, { children: jsx('span', { children: 'nested' }) }),
					jsx('i', { title, children: 'after' }),
				],
			});

		container.innerHTML = `<section><${lifecycleChildTagName}><span>nested</span></${lifecycleChildTagName}><i data-radiant-jsx-bind-0="attr:title" title="before">after</i></section>`;
		const child = container.querySelector(lifecycleChildTagName);
		expect(child).toBeInstanceOf(LifecycleChildElement);

		const connectedBeforeHydration = LifecycleChildElement.connectedCount;
		const disconnectedBeforeHydration = LifecycleChildElement.disconnectedCount;
		root.hydrate(renderParent('before'));
		const hydratedChild = container.querySelector(lifecycleChildTagName);

		expect(LifecycleChildElement.connectedCount).toBe(connectedBeforeHydration);
		expect(LifecycleChildElement.disconnectedCount).toBe(disconnectedBeforeHydration);

		root.render(renderParent('after'));

		expect(LifecycleChildElement.connectedCount).toBe(connectedBeforeHydration);
		expect(LifecycleChildElement.disconnectedCount).toBe(disconnectedBeforeHydration);
		expect(container.querySelector(lifecycleChildTagName)).toBe(hydratedChild);
	});

	test('rebuilds a custom element when its server children do not match the authored shape', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		document.body.append(container);
		const root = createRoot(container);

		container.innerHTML = `<section><${wrappingElementTagName}><div><p>server</p></div></${wrappingElementTagName}><i data-radiant-jsx-bind-0="attr:title" title="before">after</i></section>`;
		const serverElement = container.querySelector(wrappingElementTagName);

		root.hydrate(
			jsx('section', {
				children: [
					jsx(wrappingElementTagName, { children: jsx('p', { children: 'client' }) }),
					jsx('i', { title: 'before', children: 'after' }),
				],
			}),
		);

		const hydratedElement = container.querySelector(wrappingElementTagName);
		expect(hydratedElement).not.toBe(serverElement);
		expect(hydratedElement?.querySelector(':scope > p')?.textContent).toBe('client');
		expect(hydratedElement?.querySelector(':scope > div')).toBeNull();
	});

	test('preserves unkeyed iterable positions across append and truncate updates', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderList = (values: string[]) =>
			jsx('ul', {
				children: values.map((value) => jsx('li', { children: value })),
			});

		root.render(renderList(['alpha', 'beta']));

		const initialItems = Array.from(container.querySelectorAll('li'));
		const alphaItem = initialItems[0];
		const betaItem = initialItems[1];

		root.render(renderList(['alpha updated', 'beta updated', 'gamma']));

		const expandedItems = Array.from(container.querySelectorAll('li'));
		expect(expandedItems.map((item) => item.textContent)).toEqual(['alpha updated', 'beta updated', 'gamma']);
		expect(expandedItems[0]).toBe(alphaItem);
		expect(expandedItems[1]).toBe(betaItem);

		root.render(renderList(['final alpha']));

		const truncatedItems = Array.from(container.querySelectorAll('li'));
		expect(truncatedItems.map((item) => item.textContent)).toEqual(['final alpha']);
		expect(truncatedItems[0]).toBe(alphaItem);
	});

	test('keeps a fragment sibling node when a conditional item in the fragment appears', async () => {
		const [{ Fragment, jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderPanel = (showBadge: boolean) =>
			jsx('main', {
				children: jsx(Fragment, {
					children: [jsx('button', { children: 'Save' }), showBadge ? jsx('b', { children: 'new' }) : null],
				}),
			});

		root.render(renderPanel(false));
		const button = container.querySelector('button');

		root.render(renderPanel(true));

		expect(container.querySelector('b')?.textContent).toBe('new');
		expect(container.querySelector('button')).toBe(button);
	});

	test('keeps an element when its mapped child list becomes empty', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderList = (values: string[]) =>
			jsx('section', {
				children: values.map((value) => jsx('li', { children: value })),
			});

		root.render(renderList(['alpha']));
		const section = container.querySelector('section');

		root.render(renderList([]));

		expect(container.querySelectorAll('li')).toHaveLength(0);
		expect(container.querySelector('section')).toBe(section);
	});

	test('keeps an element when a conditional child appears beside a static one', async () => {
		const [{ jsx, jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderPanel = (showBadge: boolean) =>
			jsxs('div', {
				children: [jsx('button', { children: 'Save' }), showBadge ? jsx('b', { children: 'new' }) : null],
			});

		root.render(renderPanel(false));
		const panel = container.querySelector('div');
		const button = container.querySelector('button');

		root.render(renderPanel(true));

		expect(container.querySelector('b')?.textContent).toBe('new');
		expect(container.querySelector('div')).toBe(panel);
		expect(container.querySelector('button')).toBe(button);
	});

	test('keeps an element when its only child switches between empty and content', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderLabel = (label: string | null | undefined) => jsx('p', { children: label });

		root.render(renderLabel(null));
		const paragraph = container.querySelector('p');

		root.render(renderLabel('Ready'));
		expect(container.querySelector('p')?.textContent).toBe('Ready');
		expect(container.querySelector('p')).toBe(paragraph);

		root.render(renderLabel(undefined));
		expect(container.querySelector('p')?.textContent).toBe('');
		expect(container.querySelector('p')).toBe(paragraph);
	});

	test('keeps a fragment sibling node when a leading conditional item in the fragment appears', async () => {
		const [{ Fragment, jsx, jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderPanel = (showLead: boolean) =>
			jsx('main', {
				children: jsxs(Fragment, {
					children: [showLead ? jsx('i', { children: 'lead' }) : null, jsx('button', { children: 'Save' })],
				}),
			});

		root.render(renderPanel(false));
		const button = container.querySelector('button');

		root.render(renderPanel(true));

		expect(Array.from(container.querySelector('main')!.children, (child) => child.localName)).toEqual([
			'i',
			'button',
		]);
		expect(container.querySelector('button')).toBe(button);
	});

	test('keeps a custom element when its mapped child list empties and fills', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderList = (values: string[]) =>
			jsx(booleanPropertyTagName, {
				children: values.map((value) => jsx('li', { children: value })),
			});

		root.render(renderList(['alpha']));
		const host = container.querySelector(booleanPropertyTagName);

		root.render(renderList([]));
		expect(container.querySelectorAll('li')).toHaveLength(0);
		expect(container.querySelector(booleanPropertyTagName)).toBe(host);

		root.render(renderList(['beta']));
		expect(container.querySelector('li')?.textContent).toBe('beta');
		expect(container.querySelector(booleanPropertyTagName)).toBe(host);
	});

	test('className is skipped on a native element and set as a property on a custom element', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');

		createRoot(container).render(
			jsx('div', { children: [jsx('section', { className: 'card' }), jsx('demo-card', { className: 'card' })] }),
		);

		const section = container.querySelector('section');
		expect(section?.hasAttribute('classname')).toBe(false);
		expect(section?.getAttribute('class')).toBeNull();
		expect(container.querySelector('demo-card')?.className).toBe('card');
	});

	test('a function in a native child or attribute is skipped with a warning; events and custom-element properties keep it', async () => {
		const [{ jsxDEV, resetRuntimeWarningsForTests, setDevWarningsEnabled }, { createRoot }] = await Promise.all([
			loadJsxDevRuntime(),
			loadJsxModule(),
		]);
		const container = document.createElement('div');
		const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const fn = () => 'secret source';
		const onClick = vi.fn();

		resetRuntimeWarningsForTests();
		setDevWarningsEnabled(true);

		try {
			createRoot(container).render(
				jsxDEV('div', {
					children: [
						jsxDEV('p', {
							title: fn,
							'attr:data-a': fn,
							'bool:hidden': fn,
							style: fn,
							children: [fn, 'kept'],
						}),
						jsxDEV('button', { 'on:click': onClick, children: 'go' }),
						jsxDEV('b', { style: { color: fn, marginTop: '4px' } }),
						jsxDEV(booleanPropertyTagName, { enabled: fn }),
					],
				}),
			);

			const paragraph = container.querySelector('p');
			expect(paragraph?.textContent).toBe('kept');
			expect(paragraph?.getAttributeNames()).toEqual([]);
			expect(paragraph?.hasAttribute('hidden')).toBe(false);
			expect(container.querySelector('b')?.getAttribute('style')).toBe('margin-top: 4px');
			expect(container.innerHTML).not.toContain('secret');
			expect((container.querySelector(booleanPropertyTagName) as BooleanPropertyElement).enabled).toBe(fn);

			container.querySelector('button')?.click();
			expect(onClick).toHaveBeenCalledTimes(1);

			expect(warnSpy.mock.calls.map((call) => String(call[0]))).toEqual([
				expect.stringContaining('Skipped a function in <p title>'),
				expect.stringContaining('Skipped a function in <p attr:data-a>'),
				expect.stringContaining('Skipped a function in <p bool:hidden>'),
				expect.stringContaining('Skipped a function in <p style>'),
				expect.stringContaining('Skipped a function in child of <p>'),
				expect.stringContaining('Skipped a function in style value color'),
			]);
		} finally {
			resetRuntimeWarningsForTests();
			setDevWarningsEnabled(undefined);
			warnSpy.mockRestore();
		}
	});

	test('a function that a subscribable resolves to renders as nothing and the next value takes over', async () => {
		const [{ createSubscribableJsxValue, jsxs }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
		]);
		const container = document.createElement('div');
		const fn = () => 'secret source';
		let value: unknown = 'one';
		let styleValue: unknown = { top: '1px' };
		const subscribers = new Map<(value: unknown) => void, () => unknown>();
		const bound = (read: () => unknown) =>
			createSubscribableJsxValue({
				getValue: () => read() as never,
				subscribe: (notify) => {
					subscribers.set(notify as (value: unknown) => void, read);
					return () => subscribers.delete(notify as (value: unknown) => void);
				},
			});
		const set = async (next: unknown, nextStyle: unknown) => {
			value = next;
			styleValue = nextStyle;
			for (const [notify, read] of subscribers) notify(read());
			await Promise.resolve();
		};
		const readValue = () => value;

		createRoot(container).render(
			jsxs('p', {
				title: bound(readValue),
				style: bound(() => styleValue),
				children: ['Before', bound(readValue), 'After'],
			}),
		);
		const paragraph = container.querySelector('p');
		expect(paragraph?.textContent).toBe('BeforeoneAfter');
		expect(paragraph?.getAttribute('title')).toBe('one');
		expect(paragraph?.getAttribute('style')).toBe('top: 1px');

		await set(fn, { color: fn, top: '2px' });
		expect(container.innerHTML).not.toContain('secret');
		expect(paragraph?.textContent).toBe('BeforeAfter');
		expect(paragraph?.hasAttribute('title')).toBe(false);
		expect(paragraph?.getAttribute('style')).toBe('top: 2px');

		await set('two', { top: '3px' });
		expect(paragraph?.textContent).toBe('BeforetwoAfter');
		expect(paragraph?.getAttribute('title')).toBe('two');
		expect(paragraph?.getAttribute('style')).toBe('top: 3px');
	});

	test('a textarea whose subscribable child resolves to a function shows no source', async () => {
		const [{ createSubscribableJsxValue, jsx }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
		]);
		const container = document.createElement('div');
		const fn = () => 'secret source';
		let value: unknown = 'one';
		const subscribers = new Set<(value: unknown) => void>();
		const bound = createSubscribableJsxValue({
			getValue: () => value as never,
			subscribe: (notify) => {
				subscribers.add(notify as (value: unknown) => void);
				return () => subscribers.delete(notify as (value: unknown) => void);
			},
		});

		createRoot(container).render(jsx('textarea', { children: bound }));
		const textarea = container.querySelector('textarea') as HTMLTextAreaElement;
		expect(textarea.value).toBe('one');

		value = fn;
		for (const subscriber of subscribers) subscriber(value);
		await Promise.resolve();

		expect(textarea.value).toBe('');
		expect(textarea.textContent).toBe('');
	});

	test('server light DOM renders a function that a subscribable resolves to as no node', async () => {
		const [{ createSubscribableJsxValue }, { renderServerLightDom }] = await Promise.all([
			loadJsxRuntime(),
			loadModule<typeof import('../src/server.ts')>('../src/server.ts'),
		]);
		const fn = () => 'secret source';
		const bound = createSubscribableJsxValue({ getValue: () => fn as never, subscribe: () => () => undefined });

		expect(renderServerLightDom(['a', bound, 'b'] as never, document).map((node) => node.textContent)).toEqual([
			'a',
			'b',
		]);
	});

	test('hydration adopts the server elements around a function child that rendered no node', async () => {
		const [{ createSubscribableJsxValue, jsx, jsxs }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
		]);
		const container = document.createElement('div');
		const fn = () => 'secret source';
		const bound = () =>
			createSubscribableJsxValue({ getValue: () => fn as never, subscribe: () => () => undefined });

		container.innerHTML = '<div data-radiant-jsx-bind-0="attr:title" title="t"><b>y</b><i>z</i></div>';
		const bold = container.querySelector('b');
		const italic = container.querySelector('i');
		createRoot(container).hydrate(
			jsxs('div', {
				title: 't',
				children: [bound(), jsx('b', { children: 'y' }), bound(), jsx('i', { children: 'z' })],
			}),
		);

		expect(container.querySelector('b')).toBe(bold);
		expect(container.querySelector('i')).toBe(italic);
		expect(container.querySelector('div')?.textContent).toBe('yz');
	});

	test('hydrates server HTML that left a function child and attribute out', async () => {
		const [{ createSubscribableJsxValue, jsxs }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
		]);
		const container = document.createElement('div');
		const fn = () => 'secret source';
		const bound = () =>
			createSubscribableJsxValue({ getValue: () => fn as never, subscribe: () => () => undefined });

		container.innerHTML = '<p data-radiant-jsx-bind-0="attr:title">BeforeAfter</p>';
		const paragraph = container.querySelector('p');
		createRoot(container).hydrate(jsxs('p', { title: bound(), children: ['Before', bound(), 'After'] }));

		expect(container.querySelector('p')).toBe(paragraph);
		expect(container.innerHTML).not.toContain('secret');
		expect(paragraph?.textContent).toBe('BeforeAfter');
		expect(paragraph?.hasAttribute('title')).toBe(false);
	});

	test('a markerless page adopts the server markup around an owning element and a plain function child', async () => {
		const [{ jsx, jsxs }, { canAdoptMarkerlessTemplate }] = await Promise.all([
			loadJsxRuntime(),
			loadModule<typeof import('../src/dom-render/hydration-mounted-range.ts')>(
				'../src/dom-render/hydration-mounted-range.ts',
			),
		]);
		const target = document.createElement('div');
		target.innerHTML = `<main><${markerlessResetElementTagName}></${markerlessResetElementTagName}></main>`;
		const authored = jsxs('main', {
			children: [jsx(markerlessResetElementTagName, {}), null],
		}) as TemplateResultLike;
		const template = {
			...authored,
			values: authored.values.map((value) => (value === null ? () => 'secret source' : value)),
		};

		expect(
			canAdoptMarkerlessTemplate(
				template,
				target,
				(element) => element.localName === markerlessResetElementTagName,
			),
		).toBe(true);
	});

	test('hydrates a fragment with a conditional hole and keeps its sibling when the hole fills', async () => {
		const [{ Fragment, jsx, jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderPanel = (showBadge: boolean) =>
			jsx('main', {
				children: jsxs(Fragment, {
					children: [
						jsx('button', { class: 'save', children: 'Save' }),
						showBadge ? jsx('b', { children: 'new' }) : null,
					],
				}),
			});

		container.innerHTML = HYDRATE_FRAGMENT_HOLE_HTML;
		const button = container.querySelector('button');
		root.hydrate(renderPanel(false));

		expect(container.querySelector('button')).toBe(button);
		expect(container.innerHTML).not.toContain('data-radiant-jsx-bind-');

		root.render(renderPanel(true));

		expect(container.querySelector('main > b')?.textContent).toBe('new');
		expect(container.querySelector('button')).toBe(button);
	});

	test('hydrates an element with an empty mapped list and keeps it when the list fills', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderList = (values: string[]) =>
			jsx('section', {
				class: 'list',
				children: values.map((value) => jsx('li', { children: value })),
			});

		container.innerHTML = HYDRATE_EMPTY_LIST_HTML;
		const section = container.querySelector('section');
		root.hydrate(renderList([]));

		expect(container.querySelector('section')).toBe(section);
		expect(container.innerHTML).not.toContain('data-radiant-jsx-bind-');

		root.render(renderList(['alpha']));

		expect(container.querySelector('li')?.textContent).toBe('alpha');
		expect(container.querySelector('section')).toBe(section);
	});

	test('hydrates a root fragment with holes and fills a hole before its sibling', async () => {
		const [{ Fragment, jsx, jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderRoot = (showLead: boolean) =>
			jsxs(Fragment, {
				children: [
					showLead ? jsx('i', { children: 'lead' }) : null,
					null,
					jsx('b', { class: 'tail', children: 'tail' }),
				],
			});

		container.innerHTML = HYDRATE_ROOT_HOLES_HTML;
		const tail = container.querySelector('b');
		root.hydrate(renderRoot(false));

		expect(container.querySelector('b')).toBe(tail);

		root.render(renderRoot(true));

		expect(Array.from(container.children, (child) => child.localName)).toEqual(['i', 'b']);
		expect(container.querySelector('b')).toBe(tail);
	});

	test('hydrates a root fragment holding a mapped list and keeps its nodes when the list grows', async () => {
		const [{ Fragment, jsx, jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderRoot = (values: string[]) =>
			jsxs(Fragment, {
				children: [
					values.map((value) => jsx('li', { class: value, children: value })),
					jsx('b', { class: 'tail', children: 'tail' }),
				],
			});

		container.innerHTML = HYDRATE_ROOT_LIST_HTML;
		const item = container.querySelector('li');
		const tail = container.querySelector('b');
		root.hydrate(renderRoot(['a']));

		expect(container.querySelector('li')).toBe(item);
		expect(container.querySelector('b')).toBe(tail);
		expect(container.innerHTML).not.toContain('data-radiant-jsx-bind-');

		root.render(renderRoot(['a', 'c']));

		expect(Array.from(container.children, (child) => child.className)).toEqual(['a', 'c', 'tail']);
		expect(container.querySelector('li')).toBe(item);
		expect(container.querySelector('b')).toBe(tail);
	});

	test('hydrates a root fragment holding an empty mapped list and keeps its sibling when the list fills', async () => {
		const [{ Fragment, jsx, jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderRoot = (values: string[]) =>
			jsxs(Fragment, {
				children: [
					values.map((value) => jsx('li', { children: value })),
					jsx('b', { class: 'tail', children: 'tail' }),
				],
			});

		container.innerHTML = HYDRATE_ROOT_HOLES_HTML;
		const tail = container.querySelector('b');
		root.hydrate(renderRoot([]));

		expect(container.querySelector('b')).toBe(tail);

		root.render(renderRoot(['a']));

		expect(Array.from(container.children, (child) => child.localName)).toEqual(['li', 'b']);
		expect(container.querySelector('b')).toBe(tail);
	});

	test('keeps later list items when an earlier unkeyed item hides', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderList = (hidden: string) =>
			jsx('ul', {
				children: ['alpha', 'beta'].map((value) => (value === hidden ? null : jsx('li', { children: value }))),
			});

		root.render(renderList(''));
		const beta = container.querySelectorAll('li')[1];

		root.render(renderList('alpha'));

		expect(Array.from(container.querySelectorAll('li'), (item) => item.textContent)).toEqual(['beta']);
		expect(container.querySelector('li')).toBe(beta);
	});

	test('reconciles a keyed list with hidden items by key', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderList = (values: string[], hidden: string) =>
			jsx('ul', {
				children: values.map((value) => (value === hidden ? null : jsx('li', { children: value, key: value }))),
			});

		root.render(renderList(['alpha', 'beta', 'gamma'], ''));
		const [alpha, , gamma] = Array.from(container.querySelectorAll('li'));

		root.render(renderList(['gamma', 'beta', 'alpha'], 'beta'));

		const items = Array.from(container.querySelectorAll('li'));
		expect(items.map((item) => item.textContent)).toEqual(['gamma', 'alpha']);
		expect(items[0]).toBe(gamma);
		expect(items[1]).toBe(alpha);
	});

	test('keeps a following list item when an earlier nested list grows', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const renderItem = (value: string) => jsx('li', { children: value });

		const renderList = (first: string[]) =>
			jsx('ul', { children: [first.map(renderItem), ['tail'].map(renderItem)] });

		root.render(renderList(['a']));
		const tail = container.querySelectorAll('li')[1];

		root.render(renderList(['a', 'b']));

		expect(Array.from(container.querySelectorAll('li'), (item) => item.textContent)).toEqual(['a', 'b', 'tail']);
		expect(container.querySelectorAll('li')[2]).toBe(tail);
	});

	test('keeps keyed items when a keyed group of keyed items is inserted before them', async () => {
		const [{ Fragment, jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderGroups = (groups: string[][]) =>
			jsx('ul', {
				children: groups.map((group) =>
					jsx(
						Fragment,
						{ children: group.map((value) => jsx('li', { children: value, key: value })) },
						group.join(),
					),
				),
			});

		root.render(renderGroups([['alpha']]));
		const alpha = container.querySelector('li');

		root.render(renderGroups([['beta'], ['alpha']]));

		expect(Array.from(container.querySelectorAll('li'), (item) => item.textContent)).toEqual(['beta', 'alpha']);
		expect(container.querySelectorAll('li')[1]).toBe(alpha);
	});

	test('hydrates a root fragment holding keyed rows that render nothing and shows them once they render', async () => {
		const [{ Fragment, jsx, jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const Row = ({ show, value }: { show: boolean; value: string }) =>
			show ? jsx('li', { children: value }) : null;

		const renderRoot = (show: boolean) =>
			jsxs(Fragment, {
				children: [
					jsx('h1', { class: 'title', children: 'Rows' }),
					['a'].map((value) => jsx(Row, { show, value }, value)),
				],
			});

		container.innerHTML = HYDRATE_ROOT_EMPTY_ROWS_HTML;
		const title = container.querySelector('h1');
		root.hydrate(renderRoot(false));

		expect(container.querySelector('h1')).toBe(title);
		expect(container.innerHTML).not.toContain('data-radiant-jsx-bind-');

		root.render(renderRoot(true));

		expect(Array.from(container.children, (child) => child.localName)).toEqual(['h1', 'li']);
		expect(container.querySelector('h1')).toBe(title);
	});

	test('preserves keyed DOM nodes across insertions and removals', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderList = (values: string[]) =>
			jsx('ul', {
				children: values.map((value) => jsx('li', { children: value, key: value })),
			});

		root.render(renderList(['alpha', 'beta']));

		const initialItems = Array.from(container.querySelectorAll('li'));
		const alphaItem = initialItems[0];
		const betaItem = initialItems[1];

		root.render(renderList(['beta', 'gamma', 'alpha']));

		const insertedItems = Array.from(container.querySelectorAll('li'));
		expect(insertedItems.map((item) => item.textContent)).toEqual(['beta', 'gamma', 'alpha']);
		expect(insertedItems[0]).toBe(betaItem);
		expect(insertedItems[2]).toBe(alphaItem);

		root.render(renderList(['gamma', 'alpha']));

		const finalItems = Array.from(container.querySelectorAll('li'));
		expect(finalItems.map((item) => item.textContent)).toEqual(['gamma', 'alpha']);
		expect(finalItems[1]).toBe(alphaItem);
		expect(finalItems).not.toContain(betaItem);
	});

	test('keeps keyed items when an unkeyed sibling appears, moves, or disappears', async () => {
		const [{ Fragment, jsx, jsxDEV, jsxs }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
		]);
		const factories = [jsx, jsxs, jsxDEV];

		for (const factory of factories) {
			for (const rootKind of ['list', 'fragment'] as const) {
				const container = document.createElement('div');
				const root = createRoot(container);
				const renderRoot = (loading: boolean) => {
					const children = [
						factory('li', { children: 'alpha', key: 'alpha' }),
						factory('li', { children: 'beta', key: 'beta' }),
						loading ? factory('li', { children: 'Loading...' }) : null,
					];

					return rootKind === 'list' ? factory('ul', { children }) : factory(Fragment, { children });
				};

				root.render(renderRoot(false));
				const initialItems = Array.from(container.querySelectorAll('li'));

				root.render(renderRoot(true));
				const updatedItems = Array.from(container.querySelectorAll('li'));

				expect(updatedItems.map((item) => item.textContent)).toEqual(['alpha', 'beta', 'Loading...']);
				expect(updatedItems[0]).toBe(initialItems[0]);
				expect(updatedItems[1]).toBe(initialItems[1]);

				if (factory === jsxs) {
					root.render(renderRoot(false));
					const removedItems = Array.from(container.querySelectorAll('li'));

					expect(removedItems.map((item) => item.textContent)).toEqual(['alpha', 'beta']);
					expect(removedItems[0]).toBe(initialItems[0]);
					expect(removedItems[1]).toBe(initialItems[1]);
					continue;
				}

				root.render(
					rootKind === 'list'
						? factory('ul', {
								children: [
									factory('li', { children: 'alpha', key: 'alpha' }),
									factory('li', { children: 'Loading...' }),
									factory('li', { children: 'beta', key: 'beta' }),
								],
							})
						: factory(Fragment, {
								children: [
									factory('li', { children: 'alpha', key: 'alpha' }),
									factory('li', { children: 'Loading...' }),
									factory('li', { children: 'beta', key: 'beta' }),
								],
							}),
				);
				const movedItems = Array.from(container.querySelectorAll('li'));

				expect(movedItems.map((item) => item.textContent)).toEqual(['alpha', 'Loading...', 'beta']);
				expect(movedItems[0]).toBe(initialItems[0]);
				expect(movedItems[2]).toBe(initialItems[1]);

				root.render(renderRoot(false));
				const removedItems = Array.from(container.querySelectorAll('li'));

				expect(removedItems.map((item) => item.textContent)).toEqual(['alpha', 'beta']);
				expect(removedItems[0]).toBe(initialItems[0]);
				expect(removedItems[1]).toBe(initialItems[1]);
			}
		}
	});

	test('keeps the rows of a mapped keyed list when an unkeyed sibling toggles, for every runtime and root', async () => {
		const [{ Fragment, jsx, jsxs }, { jsxDEV }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxDevRuntime(),
			loadJsxModule(),
		]);
		const factories = {
			jsx,
			jsxDEV,
			jsxDEVStatic: (type: string | typeof Fragment, props: object) => jsxDEV(type, props, undefined, true),
			jsxs,
		} as const;

		for (const [factoryName, factory] of Object.entries(factories)) {
			for (const rootKind of ['list', 'fragment'] as const) {
				const container = document.createElement('div');
				const root = createRoot(container);
				const renderRoot = (loading: boolean) => {
					const children = [
						['a', 'b'].map((row) => jsx('li', { children: row, key: row })),
						loading ? jsx('li', { children: 'Loading...' }) : null,
					];

					return rootKind === 'list' ? factory('ul', { children }) : factory(Fragment, { children });
				};
				const rows = () => Array.from(container.querySelectorAll('li'));
				const context = `${factoryName} ${rootKind}`;

				root.render(renderRoot(false));
				const [rowA, rowB] = rows();
				const expectSameRows = () => {
					expect(rows()[0], context).toBe(rowA);
					expect(rows()[1], context).toBe(rowB);
				};

				root.render(renderRoot(true));
				expect(
					rows().map((item) => item.textContent),
					context,
				).toEqual(['a', 'b', 'Loading...']);
				expectSameRows();

				root.render(renderRoot(false));
				expect(
					rows().map((item) => item.textContent),
					context,
				).toEqual(['a', 'b']);
				expectSameRows();

				root.render(renderRoot(true));
				expectSameRows();
			}
		}
	});

	test('drops a duplicate key in a list that mixes keyed and unkeyed items, as a keyed list does', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const renderList = (label: string) =>
			jsx('ul', {
				children: [
					jsx('li', { children: label, key: 'a' }),
					jsx('li', { children: `${label}-duplicate`, key: 'a' }),
					jsx('li', { children: 'x' }),
				],
			});
		const texts = () => Array.from(container.querySelectorAll('li'), (item) => item.textContent);

		root.render(renderList('first'));
		expect(texts()).toEqual(['first', 'x']);

		root.render(renderList('second'));
		expect(texts()).toEqual(['second', 'x']);

		root.render(jsx('ul', { children: [jsx('li', { children: 'x' })] }));
		expect(texts()).toEqual(['x']);
	});

	test('hydrates a mapped keyed list beside an unkeyed item and keeps its rows when the item toggles', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const renderList = (loading: boolean) =>
			jsx('ul', {
				class: 'rows',
				children: [
					['a', 'b'].map((row) => jsx('li', { children: row, key: row })),
					loading ? jsx('li', { children: 'Loading...' }) : null,
				],
			});

		container.innerHTML =
			'<ul data-radiant-jsx-bind-0="attr:class" class="rows"><li>a</li><li>b</li><li>Loading...</li></ul>';
		const [rowA, rowB] = Array.from(container.querySelectorAll('li'));
		root.hydrate(renderList(true));

		root.render(renderList(false));
		expect(Array.from(container.querySelectorAll('li'), (item) => item.textContent)).toEqual(['a', 'b']);
		expect(container.querySelectorAll('li')[0]).toBe(rowA);
		expect(container.querySelectorAll('li')[1]).toBe(rowB);

		root.render(renderList(true));
		expect(Array.from(container.querySelectorAll('li'), (item) => item.textContent)).toEqual([
			'a',
			'b',
			'Loading...',
		]);
		expect(container.querySelectorAll('li')[0]).toBe(rowA);
		expect(container.querySelectorAll('li')[1]).toBe(rowB);
	});

	test('hydrates mixed keyed lists and preserves their keyed nodes through updates and unmount', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const renderItem = (value: 'alpha' | 'beta' | 'loading') =>
			value === 'loading'
				? jsx('li', { 'data-id': value, children: 'Loading...' })
				: jsx('li', { 'data-id': value, children: value, key: value });
		const renderList = (values: Array<'alpha' | 'beta' | 'loading'>) =>
			jsx('ul', { class: 'mixed', children: values.map(renderItem) });

		container.innerHTML = `<ul data-radiant-jsx-bind-0="attr:class" class="mixed"><li data-radiant-jsx-bind-1="attr:data-id" data-id="alpha">alpha</li><li data-radiant-jsx-bind-2="attr:data-id" data-id="loading">Loading...</li><li data-radiant-jsx-bind-3="attr:data-id" data-id="beta">beta</li></ul>`;
		root.hydrate(renderList(['alpha', 'loading', 'beta']));

		const hydratedItems = Array.from(container.querySelectorAll('li'));
		root.render(renderList(['alpha', 'beta']));

		const keyedItems = Array.from(container.querySelectorAll('li'));
		expect(keyedItems.map((item) => item.textContent)).toEqual(['alpha', 'beta']);
		expect(keyedItems[0]).toBe(hydratedItems[0]);
		expect(keyedItems[1]).toBe(hydratedItems[2]);

		root.render(renderList(['beta', 'loading', 'alpha']));

		const finalItems = Array.from(container.querySelectorAll('li'));
		expect(finalItems.map((item) => item.textContent)).toEqual(['beta', 'Loading...', 'alpha']);
		expect(finalItems[0]).toBe(hydratedItems[2]);
		expect(finalItems[2]).toBe(hydratedItems[0]);

		root.unmount();
		expect(container.childNodes).toHaveLength(0);
	});

	test('replaces keyed ranges cleanly when switching back to non-keyed children', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderKeyedList = (values: string[]) =>
			jsx('ul', {
				children: values.map((value) => jsx('li', { children: value, key: value })),
			});

		const renderPlainList = (values: string[]) =>
			jsx('ul', {
				children: values.map((value) => jsx('li', { children: value })),
			});

		root.render(renderKeyedList(['alpha', 'beta']));
		const keyedItems = Array.from(container.querySelectorAll('li'));

		root.render(renderPlainList(['plain', 'list']));

		const plainItems = Array.from(container.querySelectorAll('li'));
		expect(plainItems.map((item) => item.textContent)).toEqual(['plain', 'list']);
		expect(plainItems[0]).not.toBe(keyedItems[0]);
		expect(plainItems[1]).not.toBe(keyedItems[1]);
		expect(container.innerHTML).not.toContain('radiant-jsx-child-start:keyed');
		expect(container.innerHTML).not.toContain('radiant-jsx-child-end:keyed');
	});

	test('keeps internal child anchors out of rendered DOM for mixed content updates', async () => {
		const [{ jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderCounter = (count: number) =>
			jsxs('p', {
				class: 'component-metric',
				children: ['Count: ', count],
			});

		root.render(renderCounter(15));
		expect(container.innerHTML).toBe('<p class="component-metric">Count: 15</p>');
		expect(container.innerHTML).not.toContain('radiant-jsx-child-start');
		expect(container.innerHTML).not.toContain('radiant-jsx-child-end');

		root.render(renderCounter(16));
		expect(container.innerHTML).toBe('<p class="component-metric">Count: 16</p>');
		expect(container.innerHTML).not.toContain('radiant-jsx-child-start');
		expect(container.innerHTML).not.toContain('radiant-jsx-child-end');
	});

	test('treats true child values as empty content during DOM rendering', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const template = jsx('p', {
			children: ['Before', true, 'After'],
		});

		root.render(template);

		expect(container.querySelector('p')?.textContent).toBe('BeforeAfter');
		expect(container.innerHTML).toBe(TRUE_CHILDREN_HTML);
	});

	test('nullish children remove existing child content', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		root.render(jsx('p', { children: 'alpha' }));
		const paragraph = container.querySelector('p');
		expect(paragraph?.textContent).toBe('alpha');

		root.render(jsx('p', { children: null }));
		expect(container.querySelector('p')).not.toBeNull();
		expect(container.querySelector('p')?.textContent).toBe('');

		root.render(jsx('p', { children: undefined }));
		expect(container.querySelector('p')).not.toBeNull();
		expect(container.querySelector('p')?.textContent).toBe('');
	});

	test('nullish bindings remove existing attributes, listeners, and properties', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const tagName = 'radiant-jsx-binding-receiver';

		class BindingReceiverElement extends HTMLElement {
			payload: unknown = 'unset';
		}

		customElements.define(tagName, BindingReceiverElement);

		const container = document.createElement('div');
		const root = createRoot(container);
		let clicks = 0;
		const handleClick = () => {
			clicks += 1;
		};

		root.render(
			jsx(tagName, {
				class: 'alpha',
				hidden: true,
				'on:click': handleClick,
				'prop:payload': { count: 1 },
			}),
		);

		const element = container.querySelector(tagName) as HTMLElement & { payload?: unknown };
		expect(element.getAttribute('class')).toBe('alpha');
		expect(element.hasAttribute('hidden')).toBe(true);
		expect(element.payload).toEqual({ count: 1 });

		element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		expect(clicks).toBe(1);

		root.render(
			jsx(tagName, {
				class: null,
				hidden: false,
				'on:click': null,
				'prop:payload': undefined,
			}),
		);

		const updatedElement = container.querySelector(tagName) as HTMLElement & { payload?: unknown };
		expect(updatedElement).not.toBeNull();
		expect(updatedElement.hasAttribute('class')).toBe(false);
		expect(updatedElement.hasAttribute('hidden')).toBe(false);
		expect(updatedElement.payload).toBeUndefined();

		updatedElement.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		expect(clicks).toBe(1);
	});

	test('hydrates an explicit false property over a custom-element true default', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const renderBooleanProperty = (enabled: boolean) => jsx(booleanPropertyTagName, { 'prop:enabled': enabled });

		container.innerHTML = `<${booleanPropertyTagName} data-radiant-jsx-bind-0="prop:enabled"></${booleanPropertyTagName}>`;
		const element = container.querySelector(booleanPropertyTagName) as BooleanPropertyElement;

		expect(element.enabled).toBe(true);

		root.hydrate(renderBooleanProperty(false));

		expect(element.enabled).toBe(false);
		expect(container.innerHTML).not.toContain('data-radiant-jsx-bind-');
	});

	test('applies a hydrated custom-element property once', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		container.innerHTML = `<${hydrationPropertyTagName} data-radiant-jsx-bind-0="prop:value"></${hydrationPropertyTagName}>`;
		HydrationPropertyElement.writes = 0;

		root.hydrate(jsx(hydrationPropertyTagName, { 'prop:value': 'hydrated' }));

		const element = container.querySelector(hydrationPropertyTagName) as HydrationPropertyElement;
		expect(element.value).toBe('hydrated');
		expect(HydrationPropertyElement.writes).toBe(1);
	});

	test('mounts SVG child templates with SVG namespaces under SVG parents', async () => {
		const [{ jsx, jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		root.render(
			jsx('button', {
				children: jsxs('svg', {
					viewBox: '0 0 24 24',
					children: [jsx('path', { d: 'M18 6 6 18' }), jsx('path', { d: 'm6 6 12 12' })],
				}),
			}),
		);

		const svg = container.querySelector('svg');
		const paths = Array.from(container.querySelectorAll('path'));

		expect(svg?.namespaceURI).toBe('http://www.w3.org/2000/svg');
		expect(paths).toHaveLength(2);
		expect(paths.every((path) => path.namespaceURI === 'http://www.w3.org/2000/svg')).toBe(true);
		expect(paths.every((path) => path instanceof SVGElement)).toBe(true);
	});

	test('mounts nested SVG defs with canonical camel-cased element names under HTML parents', async () => {
		const [{ jsx, jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		root.render(
			jsx('div', {
				children: jsxs('svg', {
					viewBox: '0 0 100 100',
					xmlns: 'http://www.w3.org/2000/svg',
					children: [
						jsxs('defs', {
							children: [
								jsxs('linearGradient', {
									id: 'gradient',
									children: [
										jsx('stop', { offset: '0%', 'stop-color': '#000' }),
										jsx('stop', { offset: '100%', 'stop-color': '#fff' }),
									],
								}),
								jsx('filter', {
									id: 'shadow',
									children: jsx('feDropShadow', {
										dx: '0',
										dy: '2',
										stdDeviation: '2',
									}),
								}),
							],
						}),
						jsx('rect', {
							width: '100',
							height: '100',
							fill: 'url(#gradient)',
							filter: 'url(#shadow)',
						}),
					],
				}),
			}),
		);

		const gradient = container.querySelector('linearGradient');
		const dropShadow = container.querySelector('feDropShadow');

		expect(gradient?.localName).toBe('linearGradient');
		expect(gradient?.namespaceURI).toBe('http://www.w3.org/2000/svg');
		expect(dropShadow?.localName).toBe('feDropShadow');
		expect(dropShadow?.namespaceURI).toBe('http://www.w3.org/2000/svg');
		expect(container.innerHTML).toContain('<linearGradient id="gradient">');
		expect(container.innerHTML).toContain('<feDropShadow dx="0" dy="2" stdDeviation="2"></feDropShadow>');
	});

	test('manual template results without root metadata do not poison later intrinsic SVG mounts', async () => {
		const [{ jsx, toTemplateResultLike }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const primeContainer = document.createElement('div');
		const primeRoot = createRoot(primeContainer);
		const verifyContainer = document.createElement('div');
		const verifyRoot = createRoot(verifyContainer);
		// Built through the wire-format adapter: no rootLocalName, so the renderer
		// has to infer the namespace from context rather than from root metadata.
		const manualTemplate = toTemplateResultLike({
			strings: ['<linearGradient id=', '></linearGradient>'],
			values: ['gradient'],
		});

		primeRoot.render(
			jsx('svg', {
				children: manualTemplate,
			}),
		);

		verifyRoot.render(
			jsx('svg', {
				children: jsx('linearGradient', {
					id: 'gradient',
				}),
			}),
		);

		const gradient = verifyContainer.querySelector('svg')?.firstElementChild;

		expect(gradient?.localName).toBe('linearGradient');
		expect(gradient?.namespaceURI).toBe('http://www.w3.org/2000/svg');
	});

	test('preserves namespaced SVG attributes across mount and update', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const xlinkNamespace = 'http://www.w3.org/1999/xlink';

		const renderIconUse = (href: string) =>
			jsx('svg', {
				children: jsx('use', {
					'xlink:href': href,
				}),
			});

		root.render(renderIconUse('#alpha'));

		const initialUse = container.querySelector('use');

		expect(initialUse?.getAttributeNS(xlinkNamespace, 'href')).toBe('#alpha');

		root.render(renderIconUse('#beta'));

		const updatedUse = container.querySelector('use');

		expect(updatedUse).toBe(initialUse);
		expect(updatedUse?.getAttributeNS(xlinkNamespace, 'href')).toBe('#beta');
	});

	test('switches SVG children back to HTML inside foreignObject', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		root.render(
			jsx('svg', {
				children: jsx('foreignObject', {
					children: jsx('button', {
						class: 'foreign-object-action',
						children: 'Launch',
					}),
				}),
			}),
		);

		const button = container.querySelector('.foreign-object-action');

		expect(button?.namespaceURI).toBe('http://www.w3.org/1999/xhtml');
		expect(button instanceof HTMLButtonElement).toBe(true);
	});

	test('hydrates nested SVG content with preserved namespaces and updates', async () => {
		const [{ jsx, jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const xlinkNamespace = 'http://www.w3.org/1999/xlink';

		const renderHydratedIcon = (href: string) =>
			jsx('button', {
				children: jsxs('svg', {
					viewBox: '0 0 24 24',
					children: [
						jsx('use', { 'xlink:href': href }),
						jsx('path', { d: 'M18 6 6 18' }),
						jsx('foreignObject', {
							children: jsx('span', { class: 'foreign-object-label', children: 'HTML' }),
						}),
					],
				}),
			});

		container.innerHTML = HYDRATE_NESTED_SVG_ICON_HTML;
		root.hydrate(renderHydratedIcon('#alpha'));

		const hydratedUse = container.querySelector('use');
		const hydratedPath = container.querySelector('path');
		const hydratedForeignObjectLabel = container.querySelector('.foreign-object-label');

		expect(hydratedUse?.getAttributeNS(xlinkNamespace, 'href')).toBe('#alpha');
		expect(hydratedPath?.namespaceURI).toBe('http://www.w3.org/2000/svg');
		expect(hydratedPath instanceof SVGElement).toBe(true);
		expect(hydratedForeignObjectLabel?.namespaceURI).toBe('http://www.w3.org/1999/xhtml');
		expect(hydratedForeignObjectLabel instanceof HTMLSpanElement).toBe(true);

		root.render(renderHydratedIcon('#beta'));

		expect(container.querySelector('use')).toBe(hydratedUse);
		expect(container.querySelector('use')?.getAttributeNS(xlinkNamespace, 'href')).toBe('#beta');
		expect(container.querySelector('path')?.namespaceURI).toBe('http://www.w3.org/2000/svg');
		expect(container.querySelector('.foreign-object-label')?.namespaceURI).toBe('http://www.w3.org/1999/xhtml');
	});

	test('hydrates nested SVG defs with canonical camel-cased element names under HTML parents', async () => {
		const [{ jsx, jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderGradientIcon = () =>
			jsx('div', {
				children: jsxs('svg', {
					viewBox: '0 0 100 100',
					xmlns: 'http://www.w3.org/2000/svg',
					children: [
						jsxs('defs', {
							children: [
								jsxs('linearGradient', {
									id: 'gradient',
									children: [
										jsx('stop', { offset: '0%', 'stop-color': '#000' }),
										jsx('stop', { offset: '100%', 'stop-color': '#fff' }),
									],
								}),
								jsx('filter', {
									id: 'shadow',
									children: jsx('feDropShadow', {
										dx: '0',
										dy: '2',
										stdDeviation: '2',
									}),
								}),
							],
						}),
						jsx('rect', {
							width: '100',
							height: '100',
							fill: 'url(#gradient)',
							filter: 'url(#shadow)',
						}),
					],
				}),
			});

		container.innerHTML = HYDRATE_GRADIENT_ICON_HTML;
		root.hydrate(renderGradientIcon());

		const gradient = container.querySelector('linearGradient');
		const dropShadow = container.querySelector('feDropShadow');

		expect(gradient?.localName).toBe('linearGradient');
		expect(gradient?.namespaceURI).toBe('http://www.w3.org/2000/svg');
		expect(dropShadow?.localName).toBe('feDropShadow');
		expect(dropShadow?.namespaceURI).toBe('http://www.w3.org/2000/svg');
		expect(container.innerHTML).toContain('<linearGradient id="gradient">');
		expect(container.innerHTML).toContain('<feDropShadow dx="0" dy="2" stdDeviation="2"></feDropShadow>');
	});

	test('hydrates iterable-root SSR bindings through per-child template hydration', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		let clickTotal = 0;
		const incrementAlpha = () => {
			clickTotal += 1;
		};
		const incrementBeta = () => {
			clickTotal += 10;
		};
		const renderIterableRoot = () => [
			jsx('button', {
				'on:click': incrementAlpha,
				children: 'Alpha',
			}),
			jsx('button', {
				'on:click': incrementBeta,
				children: 'Beta',
			}),
		];

		container.innerHTML = HYDRATE_ITERABLE_ROOT_HTML;
		root.hydrate(renderIterableRoot());

		const buttons = Array.from(container.querySelectorAll('button'));
		buttons[0]?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		buttons[1]?.dispatchEvent(new MouseEvent('click', { bubbles: true }));

		expect(clickTotal).toBe(11);
		expect(container.innerHTML).not.toContain('data-radiant-jsx-bind-');
	});

	test('unmount releases listeners attached during iterable-root hydration', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		document.body.append(container);
		const root = createRoot(container);
		let clickTotal = 0;
		const increment = () => {
			clickTotal += 1;
		};

		container.innerHTML = HYDRATE_ITERABLE_ROOT_HTML;
		root.hydrate([
			jsx('button', { 'on:click': increment, children: 'Alpha' }),
			jsx('button', { 'on:click': increment, children: 'Beta' }),
		]);

		const hydratedButton = container.querySelector('button');
		hydratedButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		expect(clickTotal).toBe(1);

		// No template instance owns an iterable root, so unmount must still find and
		// release the listeners hydration attached.
		root.unmount();
		container.append(hydratedButton!);
		hydratedButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));

		expect(clickTotal).toBe(1);

		container.remove();
	});

	test('reconnects list children that carry dynamic content instead of rebuilding them', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const items = [
			{ id: 'a', name: 'Alpha' },
			{ id: 'b', name: 'Beta' },
		];
		const renderList = (entries: typeof items) =>
			jsx('ul', {
				class: 'list',
				children: entries.map((item) => jsx('li', { class: 'item', 'data-id': item.id, children: item.name })),
			});

		container.innerHTML = HYDRATE_DYNAMIC_LIST_HTML;
		const serverItems = Array.from(container.querySelectorAll('li'));
		const serverText = Array.from(serverItems[0]!.childNodes).find((node) => node.nodeType === Node.TEXT_NODE);

		root.hydrate(renderList(items));

		// Identity is the only signal: rebuilding produces identical markup while
		// dropping listeners, focus, and selection. Both the elements and the text
		// nodes inside each child range are reused, not re-created.
		expect(Array.from(container.querySelectorAll('li'))).toEqual(serverItems);
		expect(Array.from(serverItems[0]!.childNodes)).toContain(serverText);
		expect(serverText?.textContent).toBe('Alpha');
		expect(container.innerHTML).not.toContain('data-radiant-jsx-bind-');

		root.render(
			renderList([
				{ id: 'a', name: 'Alpha updated' },
				{ id: 'b', name: 'Beta' },
			]),
		);

		expect(container.querySelector('li')?.textContent).toBe('Alpha updated');
		expect(Array.from(container.querySelectorAll('li'))).toEqual(serverItems);
	});

	test('reconnects list children whose template owns more than one root node', async () => {
		const [{ jsx, toTemplateResultLike }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		// Only transported payloads produce multi-root templates; createJsxElement
		// always emits exactly one root element.
		const multiRoot = () => toTemplateResultLike({ strings: ['<b>', '</b><i>tail</i>'], values: ['head'] });

		container.innerHTML =
			'<div data-radiant-jsx-bind-0="attr:class" class="host"><b>head</b><i>tail</i><b>head</b><i>tail</i></div>';
		const serverNodes = Array.from(container.querySelectorAll('b, i'));

		root.hydrate(jsx('div', { class: 'host', children: [multiRoot(), multiRoot()] }));

		expect(Array.from(container.querySelectorAll('b, i'))).toEqual(serverNodes);
		expect(container.innerHTML).not.toContain('data-radiant-jsx-bind-');
	});

	test('removes every SSR marker when hydrating attribute-only list children', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		container.innerHTML =
			'<div data-radiant-jsx-bind-0="attr:class" class="list">' +
			'<span data-radiant-jsx-bind-1="attr:class" class="chip" data-radiant-jsx-bind-2="attr:title" title="a"></span>' +
			'<span data-radiant-jsx-bind-3="attr:class" class="chip" data-radiant-jsx-bind-4="attr:title" title="b"></span>' +
			'</div>';

		root.hydrate(
			jsx('div', {
				class: 'list',
				children: ['a', 'b'].map((title) => jsx('span', { class: 'chip', title })),
			}),
		);

		// Marker names are global, so a nested child cannot strip them using its own
		// local value indexes — that left later children's markers in the document.
		expect(container.innerHTML).not.toContain('data-radiant-jsx-bind-');
	});

	test.each(['element', 'fragment'])(
		'gives the nodes after a keyed list their own markers under an element or fragment root: %s',
		async (kind) => {
			const [{ jsx, Fragment }, { createRoot }, { renderToString }] = await Promise.all([
				loadJsxRuntime(),
				loadJsxModule(),
				loadModule<typeof import('../src/server.ts')>('../src/server.ts'),
			]);
			const save = vi.fn();
			const view = () =>
				jsx(kind === 'element' ? 'div' : Fragment, {
					children: [
						jsx('ul', { children: ['a', 'b'].map((id) => jsx('li', { class: id, children: id }, id)) }),
						jsx('button', { title: 'save', 'on:click': save }),
					],
				});
			const container = document.body.appendChild(document.createElement('div'));
			container.innerHTML = renderToString(view(), { mode: 'hydrate' });
			const serverNodes = Array.from(container.querySelectorAll('li, button'));

			createRoot(container).hydrate(view());
			container.querySelector('button')!.click();

			expect(Array.from(container.querySelectorAll('li, button'))).toEqual(serverNodes);
			expect(container.querySelector('button')).toBe(serverNodes[2]);
			expect(container.innerHTML).not.toContain('data-radiant-jsx-bind-');
			expect(save).toHaveBeenCalledTimes(1);
			container.remove();
		},
	);

	test('removes SSR hydration marker attributes after template hydration', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		let clickCount = 0;
		const handleClick = () => {
			clickCount += 1;
		};
		const renderHydratedButton = (label: string, hidden = false) =>
			jsx('button', {
				class: 'action',
				hidden,
				'on:click': handleClick,
				title: label,
				children: label,
			});

		container.innerHTML = HYDRATE_BUTTON_ALPHA_HTML;
		root.hydrate(renderHydratedButton('Alpha'));

		const initialButton = container.querySelector('button');

		expect(initialButton).not.toBeNull();
		expect(container.innerHTML).not.toContain('data-radiant-jsx-bind-');

		initialButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		expect(clickCount).toBe(1);

		root.render(renderHydratedButton('Beta', true));

		const updatedButton = container.querySelector('button');

		expect(updatedButton).toBe(initialButton);
		expect(updatedButton?.textContent).toBe('Beta');
		expect(updatedButton?.getAttribute('title')).toBe('Beta');
		expect(updatedButton?.hasAttribute('hidden')).toBe(true);
		expect(container.innerHTML).not.toContain('data-radiant-jsx-bind-');
	});

	test('falls back to a full render when iterable-root hydration markers are malformed', async () => {
		const [{ jsx }, { createRoot }, { resetRuntimeWarningsForTests, setDevWarningsEnabled }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
			loadJsxDevRuntime(),
		]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

		const renderIterableRoot = () => [
			jsx('button', {
				class: 'alpha',
				'on:click': () => undefined,
				children: 'Alpha',
			}),
		];

		container.innerHTML = HYDRATE_ITERABLE_ROOT_SINGLE_HTML.replace('attr:class', 'not-a-binding').replace(
			'data-radiant-jsx-bind-1',
			'data-radiant-jsx-bind-99',
		);

		resetRuntimeWarningsForTests();
		setDevWarningsEnabled(true);

		try {
			root.hydrate(renderIterableRoot());

			expect(warnSpy).not.toHaveBeenCalled();
			expect(container.querySelector('button')?.className).toBe('alpha');
			expect(container.innerHTML).not.toContain('data-radiant-jsx-bind-');
		} finally {
			resetRuntimeWarningsForTests();
			setDevWarningsEnabled(undefined);
			warnSpy.mockRestore();
		}
	});

	test('template hydration falls back through a recoverable mismatch when SSR DOM shape drifts', async () => {
		const [{ jsx, jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderHydratedCard = (label: string) =>
			jsx('section', {
				children: jsxs('p', {
					children: ['Count: ', label],
				}),
			});

		container.innerHTML = HYDRATE_CARD_ALPHA_HTML;
		container.querySelector('p')?.remove();

		root.hydrate(renderHydratedCard('beta'));

		expect(container.innerHTML).toBe('<section><p>Count: beta</p></section>');
	});

	for (const mode of ['hydrate', 'render'] as const) {
		test(`does not adopt an element with a client root that a markerless page fills with DOM children, after ${mode}`, async () => {
			const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
			const container = document.createElement('div');
			container.innerHTML =
				`<main><${markerlessResetElementTagName}><section data-radiant-jsx-bind-0="attr:title" title="server">` +
				'<p>server</p></section></' +
				`${markerlessResetElementTagName}></main>`;
			document.body.append(container);

			const serverHost = container.querySelector(markerlessResetElementTagName) as HTMLElement;
			const childRoot = createRoot(serverHost);

			childRoot.hydrate(jsx('section', { title: 'server', children: jsx('p', { children: 'server' }) }));

			if (mode === 'hydrate') {
				childRoot.hydrate(jsx('section', { title: 'client', children: 'client' }));
			} else {
				childRoot.render(jsx('section', { title: 'client', children: 'client' }));
			}

			createRoot(container).hydrate(
				jsx('main', {
					children: jsx(markerlessResetElementTagName, { children: jsx('p', { children: 'authored' }) }),
				}),
			);

			expect(container.querySelector(markerlessResetElementTagName)).not.toBe(serverHost);
			expect(container.innerHTML).toBe(
				`<main><${markerlessResetElementTagName}><p>authored</p></${markerlessResetElementTagName}></main>`,
			);
			container.remove();
		});
	}

	test('hydrate inserts empty text nodes of a child list, which the server markup has no node for', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const [start, end] = [document.createTextNode(''), document.createTextNode('')];
		container.innerHTML = '<p data-radiant-jsx-bind-0="attr:class" class="list"><b>one</b></p>';
		const serverItem = container.querySelector('b');

		createRoot(container).hydrate(
			jsx('p', { class: 'list', children: [start, jsx('b', { children: 'one' }), end] }),
		);

		expect(container.querySelector('b')).toBe(serverItem);
		expect(start.compareDocumentPosition(serverItem as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
		expect(end.compareDocumentPosition(serverItem as Node)).toBe(Node.DOCUMENT_POSITION_PRECEDING);
	});

	test('hydrate performs a full rerender when the target has no hydration markers', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const renderView = (label: string) => jsx('button', { class: 'action', children: label });

		container.innerHTML = PLAIN_BUTTON_ALPHA_HTML;
		const serverButton = container.querySelector('button');

		root.hydrate(renderView('beta'));

		const hydratedButton = container.querySelector('button');
		expect(hydratedButton).not.toBe(serverButton);
		expect(container.innerHTML).toBe('<button class="action">beta</button>');
	});

	test('warns when external DOM mutation detaches renderer-managed child anchors', async () => {
		const [{ jsx, jsxs }, { createRoot }, { resetRuntimeWarningsForTests, setDevWarningsEnabled }] =
			await Promise.all([loadJsxRuntime(), loadJsxModule(), loadJsxDevRuntime()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

		const renderNestedChild = (value: string) =>
			jsxs('p', {
				children: [jsx('strong', { children: value }), 'tail'],
			});

		root.render(renderNestedChild('alpha'));
		const paragraph = container.querySelector('p');
		paragraph!.innerHTML = 'external';

		resetRuntimeWarningsForTests();
		setDevWarningsEnabled(true);

		try {
			root.render(jsxs('p', { children: ['beta', 'tail'] }));
			expect(warnSpy).toHaveBeenCalled();
			expect(String(warnSpy.mock.calls[0]?.[0] ?? '')).toContain(
				'A renderer-managed DOM range was mutated outside Radiant JSX control',
			);
		} finally {
			resetRuntimeWarningsForTests();
			setDevWarningsEnabled(undefined);
			warnSpy.mockRestore();
		}
	});

	test('a slot that is its element only child recovers after outside code replaces the element content', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		root.render(jsx('p', { children: jsx('strong', { children: 'alpha' }) }));
		const paragraph = container.querySelector('p')!;
		paragraph.innerHTML = 'external';

		root.render(jsx('p', { children: 'beta' }));
		expect(container.querySelector('p')).toBe(paragraph);
		expect(paragraph.innerHTML).toBe('beta');
	});

	test('hydrates adjacent attribute-only child templates without crossing sibling ranges', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderHydratedField = (id: string, label: string, hidden = false) =>
			jsx('input', {
				'aria-label': label,
				'data-id': id,
				hidden,
				title: label,
				type: 'text',
			});

		const renderHydratedFields = (alphaLabel: string, betaLabel: string, betaHidden = false) =>
			jsx('section', {
				children: [
					renderHydratedField('alpha', alphaLabel),
					renderHydratedField('beta', betaLabel, betaHidden),
				],
			});

		container.innerHTML = HYDRATE_ADJACENT_FIELDS_HTML;
		root.hydrate(renderHydratedFields('Alpha', 'Beta'));

		const initialInputs = Array.from(container.querySelectorAll('input'));
		const alphaInput = initialInputs[0];
		const betaInput = initialInputs[1];

		expect(alphaInput?.getAttribute('title')).toBe('Alpha');
		expect(betaInput?.getAttribute('title')).toBe('Beta');

		root.render(renderHydratedFields('Alpha updated', 'Beta updated', true));

		const updatedInputs = Array.from(container.querySelectorAll('input'));

		expect(updatedInputs).toHaveLength(2);
		expect(updatedInputs[0]).toBe(alphaInput);
		expect(updatedInputs[1]).toBe(betaInput);
		expect(updatedInputs[0]?.getAttribute('title')).toBe('Alpha updated');
		expect(updatedInputs[0]?.getAttribute('aria-label')).toBe('Alpha updated');
		expect(updatedInputs[1]?.getAttribute('title')).toBe('Beta updated');
		expect(updatedInputs[1]?.getAttribute('aria-label')).toBe('Beta updated');
		expect(updatedInputs[1]?.hasAttribute('hidden')).toBe(true);
	});

	test('does not lose generator children when keyed detection falls back to indexed mode', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		function* children() {
			yield jsx('li', { children: 'alpha', key: 'alpha' });
			yield jsx('li', { children: 'beta' });
			yield jsx('li', { children: 'gamma' });
		}

		root.render(
			jsx('ul', {
				children: children(),
			}),
		);

		expect(Array.from(container.querySelectorAll('li')).map((item) => item.textContent)).toEqual([
			'alpha',
			'beta',
			'gamma',
		]);
	});

	test('renders a generator used as a direct root value', async () => {
		const [{ createRoot }] = await Promise.all([loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		function* children() {
			yield 'first';
			yield 'second';
		}

		root.render(children());
		expect(container.textContent).toBe('firstsecond');
	});

	test('reuses a generator snapshot across later renders of the same iterator', async () => {
		const [{ createRoot }] = await Promise.all([loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		function* children() {
			yield 'first';
			yield 'second';
		}

		const items = children();

		root.render(items);
		expect(container.textContent).toBe('firstsecond');
		const firstNodes = Array.from(container.childNodes);

		root.render(items);
		expect(container.textContent).toBe('firstsecond');
		expect(Array.from(container.childNodes)).toEqual(firstNodes);
	});

	test('hydrates generator list children without rebuilding SSR nodes', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		function* items() {
			yield jsx('li', { class: 'item', 'data-id': 'a', children: 'Alpha' });
			yield jsx('li', { class: 'item', 'data-id': 'b', children: 'Beta' });
		}

		container.innerHTML = HYDRATE_DYNAMIC_LIST_HTML;
		const serverItems = Array.from(container.querySelectorAll('li'));

		root.hydrate(jsx('ul', { class: 'list', children: items() }));

		expect(Array.from(container.querySelectorAll('li'))).toEqual(serverItems);
		expect(container.querySelector('li')?.textContent).toBe('Alpha');
		expect(container.innerHTML).not.toContain('data-radiant-jsx-bind-');

		root.unmount();
		expect(container.childNodes).toHaveLength(0);
	});

	test('consumes a root iterable exactly once', async () => {
		const [{ createRoot }] = await Promise.all([loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		let consumeCount = 0;
		const iterable = {
			[Symbol.iterator]() {
				consumeCount += 1;
				return ['first', 'second'][Symbol.iterator]();
			},
		};

		root.render(iterable);
		expect(consumeCount).toBe(1);
		expect(container.textContent).toBe('firstsecond');
	});

	test('reactive sources that emit a fresh generator are consumed once per snapshot', async () => {
		const [{ createSubscribableJsxValue }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const subscribers = new Set<(value: Iterable<string>) => void>();
		let round = 0;
		let consumeCount = 0;
		const boundChildren = createSubscribableJsxValue({
			getValue: (): Iterable<string> => {
				const items = [`a${round}`, `b${round}`];
				return {
					[Symbol.iterator]() {
						consumeCount += 1;
						return items[Symbol.iterator]();
					},
				};
			},
			subscribe: (notify) => {
				subscribers.add(notify);
				return () => {
					subscribers.delete(notify);
				};
			},
		});

		root.render(boundChildren);
		expect(consumeCount).toBe(1);
		expect(container.textContent).toBe('a0b0');

		round = 1;
		for (const subscriber of subscribers) {
			subscriber(boundChildren.getValue());
		}
		await Promise.resolve();

		expect(consumeCount).toBe(2);
		expect(container.textContent).toBe('a1b1');
	});

	test('counter-style updates only mutate the reactive text node', async () => {
		const [{ jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderCounterCard = (count: number) =>
			jsxs('section', {
				class: 'component-card component-card--counter',
				children: [
					jsxs('p', { class: 'component-tag', children: ['RadiantElement'] }),
					jsxs('h3', { children: ['SSR counter rendered in Nitro'] }),
					jsxs('p', {
						class: 'component-copy',
						children: [
							'This card uses the new ',
							jsxs('code', { children: ['render()'] }),
							' + ',
							jsxs('code', { children: ['update()'] }),
							' flow instead of manual ',
							jsxs('code', { children: ['render(template)'] }),
							' calls.',
						],
					}),
					jsxs('p', { class: 'component-metric', children: ['Count: ', count] }),
				],
			});

		root.render(renderCounterCard(15));

		const mutations: MutationRecord[] = [];
		const observer = new MutationObserver((records) => {
			mutations.push(...records);
		});

		observer.observe(container, {
			characterData: true,
			characterDataOldValue: true,
			childList: true,
			subtree: true,
		});

		root.render(renderCounterCard(16));
		await Promise.resolve();
		observer.disconnect();

		expect(container.innerHTML).toContain('<p class="component-metric">Count: 16</p>');
		expect(mutations.filter((mutation) => mutation.type === 'childList')).toHaveLength(0);
		expect(mutations.filter((mutation) => mutation.type === 'characterData')).toHaveLength(1);
		expect(mutations.find((mutation) => mutation.type === 'characterData')?.oldValue).toBe('15');
	});

	test('unsafeHtml mounts trusted markup as DOM nodes instead of escaped text', async () => {
		const [{ jsx, unsafeHtml }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		root.render(
			jsx('div', {
				children: unsafeHtml('<span data-trusted="yes">Trusted</span>'),
			}),
		);

		expect(container.innerHTML).toBe('<div><span data-trusted="yes">Trusted</span></div>');
		expect(container.querySelector('span')?.getAttribute('data-trusted')).toBe('yes');
	});

	test('subscribable child values patch their own text node without rerendering the parent tree', async () => {
		const [{ createSubscribableJsxValue, jsxs }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
		]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const subscribers = new Set<(value: number) => void>();
		let count = 15;
		const boundCount = createSubscribableJsxValue({
			getValue: () => count,
			subscribe: (notify) => {
				subscribers.add(notify);
				return () => {
					subscribers.delete(notify);
				};
			},
		});

		root.render(
			jsxs('p', {
				class: 'component-metric',
				children: ['Count: ', boundCount],
			}),
		);

		const mutations: MutationRecord[] = [];
		const observer = new MutationObserver((records) => {
			mutations.push(...records);
		});

		observer.observe(container, {
			characterData: true,
			characterDataOldValue: true,
			childList: true,
			subtree: true,
		});

		count = 16;

		for (const subscriber of subscribers) {
			subscriber(count);
		}

		await Promise.resolve();
		observer.disconnect();

		expect(container.innerHTML).toBe('<p class="component-metric">Count: 16</p>');
		expect(mutations.filter((mutation) => mutation.type === 'childList')).toHaveLength(0);
		expect(mutations.filter((mutation) => mutation.type === 'characterData')).toHaveLength(1);
		expect(mutations.find((mutation) => mutation.type === 'characterData')?.oldValue).toBe('15');
	});

	test('hydrates adjacent dynamic text children the browser collapsed into one text node', async () => {
		const [{ jsx, jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const renderCounter = (current: number, total: number) =>
			jsxs('div', {
				'data-active': current === 1,
				children: [
					jsx('p', { children: 'Heading' }),
					jsxs('span', {
						class: 'counter',
						children: ['Step ', current, ' of ', total],
					}),
				],
			});

		container.innerHTML =
			'<div data-radiant-jsx-bind-0="attr:data-active" data-active="true"><p>Heading</p><span data-radiant-jsx-bind-1="attr:class" class="counter">Step 1 of 2</span></div>';
		const counterNode = container.querySelector('.counter');

		root.hydrate(renderCounter(1, 2));

		expect(container.querySelector('.counter')).toBe(counterNode);
		expect(counterNode?.textContent).toBe('Step 1 of 2');

		root.render(renderCounter(2, 2));

		expect(container.querySelector('.counter')).toBe(counterNode);
		expect(counterNode?.textContent).toBe('Step 2 of 2');

		root.render(renderCounter(3, 4));

		expect(container.querySelector('.counter')).toBe(counterNode);
		expect(counterNode?.textContent).toBe('Step 3 of 4');
	});

	test.each([null, undefined, false, true, ''])(
		'hydrates collapsed text around a reactive empty child (%s)',
		async (initialValue) => {
			const [{ createSubscribableJsxValue, jsxs }, { createRoot }] = await Promise.all([
				loadJsxRuntime(),
				loadJsxModule(),
			]);
			const container = document.createElement('div');
			const root = createRoot(container);
			let value: string | boolean | null | undefined = initialValue;
			const subscribers = new Set<(value: string | boolean | null | undefined) => void>();
			const boundValue = createSubscribableJsxValue({
				getValue: () => value,
				subscribe: (notify) => {
					subscribers.add(notify);
					return () => {
						subscribers.delete(notify);
					};
				},
			});

			container.innerHTML = '<p data-radiant-jsx-bind-0="attr:class" class="text-runs">BeforeAfter</p>';
			const paragraph = container.querySelector('p');
			root.hydrate(jsxs('p', { class: 'text-runs', children: ['Before', boundValue, 'After'] }));

			expect(container.querySelector('p')).toBe(paragraph);
			expect(container.textContent).toBe('BeforeAfter');

			for (const nextValue of [' middle ', '', ' again ']) {
				value = nextValue;
				for (const subscriber of subscribers) {
					subscriber(value);
				}
				await Promise.resolve();

				expect(container.querySelector('p')).toBe(paragraph);
				expect(container.textContent).toBe(`Before${nextValue}After`);
			}

			root.unmount();
			expect(subscribers.size).toBe(0);
		},
	);

	test('hydrates multiple collapsed text runs separated by an element', async () => {
		const [{ jsx, jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const view = (current: number, total: number) =>
			jsxs('p', {
				class: 'text-runs',
				children: ['Step ', current, jsx('b', { children: ' / ' }), 'Total ', total],
			});

		container.innerHTML = '<p data-radiant-jsx-bind-0="attr:class" class="text-runs">Step 1<b> / </b>Total 2</p>';
		const paragraph = container.querySelector('p');
		const separator = container.querySelector('b');
		root.hydrate(view(1, 2));

		expect(container.querySelector('p')).toBe(paragraph);
		expect(container.querySelector('b')).toBe(separator);
		expect(container.textContent).toBe('Step 1 / Total 2');

		root.render(view(3, 40));

		expect(container.querySelector('p')).toBe(paragraph);
		expect(container.querySelector('b')).toBe(separator);
		expect(container.textContent).toBe('Step 3 / Total 40');
		root.unmount();
	});

	test('hydrated subscribable child values patch without rerendering the parent tree', async () => {
		const [{ createSubscribableJsxValue, jsxs }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
		]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const subscribers = new Set<(value: number) => void>();
		let count = 15;
		const boundCount = createSubscribableJsxValue({
			getValue: () => count,
			subscribe: (notify) => {
				subscribers.add(notify);
				return () => {
					subscribers.delete(notify);
				};
			},
		});
		const renderMetric = () =>
			jsxs('p', {
				class: 'component-metric',
				children: ['Count: ', boundCount],
			});

		container.innerHTML = HYDRATE_METRIC_HTML;
		root.hydrate(renderMetric());

		expect(container.querySelector('p')?.textContent).toBe('Count: 15');

		count = 16;

		for (const subscriber of subscribers) {
			subscriber(count);
		}

		await Promise.resolve();

		expect(container.querySelector('p')?.textContent).toBe('Count: 16');
	});

	test('hydration subscribes exactly once per reactive child and leaves nothing behind on unmount', async () => {
		const [{ createSubscribableJsxValue, jsxs }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
		]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const subscribers = new Set<(value: number) => void>();
		let subscribeCalls = 0;
		let count = 15;
		const boundCount = createSubscribableJsxValue({
			getValue: () => count,
			subscribe: (notify) => {
				subscribeCalls += 1;
				subscribers.add(notify);
				return () => {
					subscribers.delete(notify);
				};
			},
		});

		container.innerHTML = HYDRATE_METRIC_HTML;
		root.hydrate(
			jsxs('p', {
				class: 'component-metric',
				children: ['Count: ', boundCount],
			}),
		);

		// Hydration planning must never mount the subtree it is measuring: one live
		// binding means exactly one subscription, with no detached extras retained.
		expect(subscribeCalls).toBe(1);
		expect(subscribers.size).toBe(1);

		root.unmount();

		expect(subscribers.size).toBe(0);
	});

	test('hydrates a reactive root snapshot and unsubscribes on unmount', async () => {
		const [{ createSubscribableJsxValue, jsxs }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
		]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const viewSubscribers = new Set<(value: JsxRenderable) => void>();
		const childSubscribers = new Set<(value: number) => void>();
		let count = 15;
		const boundCount = createSubscribableJsxValue({
			getValue: () => count,
			subscribe: (notify) => {
				childSubscribers.add(notify);
				return () => {
					childSubscribers.delete(notify);
				};
			},
		});
		const view = createSubscribableJsxValue({
			getValue: () =>
				jsxs('p', {
					class: 'component-metric',
					children: ['Count: ', boundCount],
				}),
			subscribe: (notify) => {
				viewSubscribers.add(notify);
				return () => {
					viewSubscribers.delete(notify);
				};
			},
		});

		container.innerHTML = HYDRATE_METRIC_HTML;
		const paragraph = container.querySelector('p');

		root.hydrate(view);

		expect(container.querySelector('p')).toBe(paragraph);
		expect(paragraph?.textContent).toBe('Count: 15');
		expect(viewSubscribers.size).toBe(1);
		expect(childSubscribers.size).toBe(1);

		count = 16;
		for (const subscriber of childSubscribers) {
			subscriber(count);
		}
		await Promise.resolve();

		expect(container.querySelector('p')).toBe(paragraph);
		expect(paragraph?.textContent).toBe('Count: 16');

		const nextChildSubscribers = new Set<(value: number) => void>();
		let nextCount = 20;
		const nextBoundCount = createSubscribableJsxValue({
			getValue: () => nextCount,
			subscribe: (notify) => {
				nextChildSubscribers.add(notify);
				return () => {
					nextChildSubscribers.delete(notify);
				};
			},
		});

		for (const subscriber of viewSubscribers) {
			subscriber(
				jsxs('p', {
					class: 'component-metric',
					children: ['Count: ', nextBoundCount],
				}),
			);
		}
		await Promise.resolve();

		expect(childSubscribers.size).toBe(0);
		expect(nextChildSubscribers.size).toBe(1);
		expect(viewSubscribers.size).toBe(1);
		expect(container.querySelector('p')?.textContent).toBe('Count: 20');

		root.unmount();

		expect(viewSubscribers.size).toBe(0);
		expect(childSubscribers.size).toBe(0);
		expect(nextChildSubscribers.size).toBe(0);
	});

	test('hydrating a non-template root falls back to a client render', async () => {
		const [{ createRoot }] = await Promise.all([loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		container.innerHTML = HYDRATE_BUTTON_ALPHA_HTML;
		const serverButton = container.querySelector('button');

		root.hydrate('hello');

		expect(container.textContent).toBe('hello');
		expect(container.querySelector('button')).toBeNull();
		expect(serverButton && container.contains(serverButton)).toBe(false);
	});

	test('hydrated fragment subscribable child values patch without rerendering the parent tree', async () => {
		const [{ createSubscribableJsxValue, Fragment, jsx, jsxs }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
		]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const subscribers = new Set<(value: number) => void>();
		let count = 2;
		const boundCount = createSubscribableJsxValue({
			getValue: () => count,
			subscribe: (notify) => {
				subscribers.add(notify);
				return () => {
					subscribers.delete(notify);
				};
			},
		});
		const renderCounter = () =>
			jsxs(Fragment, {
				children: [
					jsx('button', { id: 'dec', children: '-' }),
					jsx('span', { id: 'metric', children: boundCount }),
					jsx('button', { id: 'inc', children: '+' }),
				],
			});

		container.innerHTML = HYDRATE_FRAGMENT_COUNTER_HTML;
		root.hydrate(renderCounter());

		expect(container.querySelector('#metric')?.textContent).toBe('2');

		count = 3;

		for (const subscriber of subscribers) {
			subscriber(count);
		}

		await Promise.resolve();

		expect(container.querySelector('#metric')?.textContent).toBe('3');
	});

	test('unmount of a hydrated fragment releases reactive child subscriptions', async () => {
		const [{ createSubscribableJsxValue, Fragment, jsx, jsxs }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
		]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const subscribers = new Set<(value: number) => void>();
		let count = 2;
		const boundCount = createSubscribableJsxValue({
			getValue: () => count,
			subscribe: (notify) => {
				subscribers.add(notify);
				return () => {
					subscribers.delete(notify);
				};
			},
		});

		container.innerHTML = HYDRATE_FRAGMENT_COUNTER_HTML;
		root.hydrate(
			jsxs(Fragment, {
				children: [
					jsx('button', { id: 'dec', children: '-' }),
					jsx('span', { id: 'metric', children: boundCount }),
					jsx('button', { id: 'inc', children: '+' }),
				],
			}),
		);

		expect(subscribers.size).toBe(1);
		root.unmount();
		expect(subscribers.size).toBe(0);
	});

	test('replacement render of a hydrated fragment disposes the previous subscription', async () => {
		const [{ createSubscribableJsxValue, Fragment, jsx, jsxs }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
		]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const firstSubscribers = new Set<(value: number) => void>();
		const secondSubscribers = new Set<(value: string) => void>();
		const boundCount = createSubscribableJsxValue({
			getValue: (): number => 2,
			subscribe: (notify) => {
				firstSubscribers.add(notify);
				return () => {
					firstSubscribers.delete(notify);
				};
			},
		});
		const boundLabel = createSubscribableJsxValue({
			getValue: (): string => 'ready',
			subscribe: (notify) => {
				secondSubscribers.add(notify);
				return () => {
					secondSubscribers.delete(notify);
				};
			},
		});

		container.innerHTML = HYDRATE_FRAGMENT_COUNTER_HTML;
		root.hydrate(
			jsxs(Fragment, {
				children: [
					jsx('button', { id: 'dec', children: '-' }),
					jsx('span', { id: 'metric', children: boundCount }),
					jsx('button', { id: 'inc', children: '+' }),
				],
			}),
		);
		expect(firstSubscribers.size).toBe(1);

		root.render(jsx('p', { children: boundLabel }));
		expect(firstSubscribers.size).toBe(0);
		expect(secondSubscribers.size).toBe(1);
		expect(container.querySelector('p')?.textContent).toBe('ready');

		root.unmount();
		expect(secondSubscribers.size).toBe(0);
	});

	test('unmount releases native listeners attached during iterable-root hydration', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		document.body.append(container);
		const root = createRoot(container);
		let clickTotal = 0;
		const increment = () => {
			clickTotal += 1;
		};

		container.innerHTML = HYDRATE_ITERABLE_NATIVE_CLICK_HTML;
		root.hydrate([
			jsx('button', { 'on-native:click': increment, children: 'Alpha' }),
			jsx('button', { 'on-native:click': increment, children: 'Beta' }),
		]);

		const hydratedButton = container.querySelector('button');
		hydratedButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		expect(clickTotal).toBe(1);

		root.unmount();
		container.append(hydratedButton!);
		hydratedButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		expect(clickTotal).toBe(1);

		container.remove();
	});

	test('iterable hydration disposes an earlier sibling subscription when a later child fails', async () => {
		const [{ createSubscribableJsxValue, jsx }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
		]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const subscribers = new Set<(value: number) => void>();
		const boundCount = createSubscribableJsxValue({
			getValue: (): number => 2,
			subscribe: (notify) => {
				subscribers.add(notify);
				return () => {
					subscribers.delete(notify);
				};
			},
		});

		container.innerHTML = '<span data-radiant-jsx-bind-0="attr:id" id="metric">2</span><button>nested</button>';
		root.hydrate([jsx('span', { id: 'metric', children: boundCount }), [jsx('button', { children: 'nested' })]]);

		expect(subscribers.size).toBe(1);
		expect(container.querySelector('#metric')?.textContent).toBe('2');
		expect(container.querySelector('button')?.textContent).toBe('nested');

		root.unmount();
		expect(subscribers.size).toBe(0);
	});

	test('incomplete template hydration disposes parts that already subscribed', async () => {
		const [{ createSubscribableJsxValue, toTemplateResultLike }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
		]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const subscribers = new Set<(value: number) => void>();
		const boundCount = createSubscribableJsxValue({
			getValue: (): number => 2,
			subscribe: (notify) => {
				subscribers.add(notify);
				return () => {
					subscribers.delete(notify);
				};
			},
		});
		const mismatchedTemplate = toTemplateResultLike({
			strings: ['<p id=', '>', '</p><span class=', '>gone</span>'],
			values: ['m', boundCount, 'missing'],
		});

		container.innerHTML = '<p data-radiant-jsx-bind-0="attr:id" id="m">2</p>';
		root.hydrate(mismatchedTemplate);

		expect(container.querySelector('span')?.textContent).toBe('gone');
		expect(subscribers.size).toBe(1);

		root.unmount();
		expect(subscribers.size).toBe(0);
	});

	test('hydrated keyed fragment children keep identity and field state on the next render', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const renderFields = (ids: string[]) => ids.map((id) => jsx('input', { key: id, id, type: 'text' }));

		container.innerHTML = HYDRATE_KEYED_INPUTS_HTML;
		root.hydrate(renderFields(['a', 'b']));

		const inputA = container.querySelector('#a');
		const inputB = container.querySelector('#b');
		expect(inputA).toBeInstanceOf(HTMLInputElement);
		(inputA as HTMLInputElement).value = 'typed';

		root.render(renderFields(['a', 'b']));
		expect(container.querySelector('#a')).toBe(inputA);
		expect(container.querySelector('#b')).toBe(inputB);
		expect((inputA as HTMLInputElement).value).toBe('typed');

		root.render(renderFields(['b', 'a']));
		expect(Array.from(container.querySelectorAll('input'))).toEqual([inputB, inputA]);
		expect((inputA as HTMLInputElement).value).toBe('typed');
	});

	test('signal-like child values patch their own text node without rerendering the parent tree', async () => {
		const [{ jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const subscribers = new Set<(value: number) => void>();
		let count = 3;
		const boundCount = {
			get: () => count,
			subscribe: (notify: (value: number) => void) => {
				subscribers.add(notify);

				return () => {
					subscribers.delete(notify);
				};
			},
		};

		root.render(
			jsxs('p', {
				class: 'component-metric',
				children: ['Signal count: ', boundCount],
			}),
		);

		const mutations: MutationRecord[] = [];
		const observer = new MutationObserver((records) => {
			mutations.push(...records);
		});

		observer.observe(container, {
			characterData: true,
			characterDataOldValue: true,
			childList: true,
			subtree: true,
		});

		count = 4;

		for (const subscriber of subscribers) {
			subscriber(count);
		}

		await Promise.resolve();
		observer.disconnect();

		expect(container.innerHTML).toBe('<p class="component-metric">Signal count: 4</p>');
		expect(mutations.filter((mutation) => mutation.type === 'childList')).toHaveLength(0);
		expect(mutations.filter((mutation) => mutation.type === 'characterData')).toHaveLength(1);
		expect(mutations.find((mutation) => mutation.type === 'characterData')?.oldValue).toBe('3');
	});

	test('unchanged boolean bindings do not rewrite attributes and restore external changes', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const render = () => root.render(jsx('input', { required: true, 'bool:inert': false }));
		render();
		const input = container.querySelector('input')!;
		const observer = new MutationObserver(() => {});
		observer.observe(input, { attributes: true });
		render();
		expect(observer.takeRecords()).toHaveLength(0);
		input.removeAttribute('required');
		input.setAttribute('inert', '');
		observer.takeRecords();
		render();
		expect(input.hasAttribute('required')).toBe(true);
		expect(input.hasAttribute('inert')).toBe(false);
		expect(observer.takeRecords()).toHaveLength(2);
		observer.disconnect();
	});

	test('boolean bindings update namespaced attributes', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const render = (enabled: boolean) =>
			root.render(jsx('svg', { children: jsx('use', { 'bool:xlink:href': enabled }) }));
		render(true);
		const use = container.querySelector('use')!;
		expect(use.getAttributeNS('http://www.w3.org/1999/xlink', 'href')).toBe('');
		render(false);
		expect(use.hasAttributeNS('http://www.w3.org/1999/xlink', 'href')).toBe(false);
	});

	test('a boolean attribute whose signal starts undefined is absent for false and present for true', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const subscribers = new Set<(value: boolean | undefined) => void>();
		let hidden: boolean | undefined;
		const hiddenSignal = {
			get: () => hidden,
			subscribe: (notify: (value: boolean | undefined) => void) => {
				subscribers.add(notify);
				return () => {
					subscribers.delete(notify);
				};
			},
		};
		const setHidden = (value: boolean) => {
			hidden = value;
			for (const notify of subscribers) notify(value);
		};

		createRoot(container).render(jsx('div', { hidden: hiddenSignal, children: 'x' }));
		const element = container.querySelector('div');
		expect(element?.hasAttribute('hidden')).toBe(false);

		setHidden(false);
		expect(element?.hasAttribute('hidden')).toBe(false);

		setHidden(true);
		expect(element?.getAttribute('hidden')).toBe('');
	});

	test('attr: on a boolean attribute and bool: on any attribute bind by presence', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const view = (value: boolean) =>
			jsx('div', {
				children: [jsx('span', { 'attr:hidden': value }), jsx('demo-panel', { 'bool:expanded': value })],
			});

		root.render(view(false));
		expect(container.querySelector('span')?.hasAttribute('hidden')).toBe(false);
		expect(container.querySelector('demo-panel')?.hasAttribute('expanded')).toBe(false);

		root.render(view(true));
		expect(container.querySelector('span')?.getAttribute('hidden')).toBe('');
		expect(container.querySelector('demo-panel')?.getAttribute('expanded')).toBe('');
	});

	test('a boolean attribute writes a later string as given and null under bool: removes the attribute', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const subscribers = new Set<(value: boolean | string | null) => void>();
		let value: boolean | string | null = true;
		const signal = {
			get: () => value,
			subscribe: (notify: (next: boolean | string | null) => void) => {
				subscribers.add(notify);
				return () => {
					subscribers.delete(notify);
				};
			},
		};
		const set = (next: boolean | string | null) => {
			value = next;
			for (const notify of subscribers) notify(next);
		};
		const container = document.createElement('div');

		createRoot(container).render(
			jsx('div', {
				children: [jsx('section', { hidden: signal }), jsx('demo-panel', { 'bool:expanded': signal })],
			}),
		);
		const section = container.querySelector('section');
		const panel = container.querySelector('demo-panel');
		expect(section?.getAttribute('hidden')).toBe('');

		set('until-found');
		expect(section?.getAttribute('hidden')).toBe('until-found');

		set(false);
		expect(section?.hasAttribute('hidden')).toBe(false);

		set(true);
		expect(panel?.getAttribute('expanded')).toBe('');

		set(null);
		expect(panel?.hasAttribute('expanded')).toBe(false);
	});

	test('hydrates a bool: binding and keeps toggling it by presence', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const subscribers = new Set<(value: boolean | null) => void>();
		let inert: boolean | null = true;
		const inertSignal = {
			get: () => inert,
			subscribe: (notify: (value: boolean | null) => void) => {
				subscribers.add(notify);
				return () => {
					subscribers.delete(notify);
				};
			},
		};
		const set = (next: boolean | null) => {
			inert = next;
			for (const notify of subscribers) notify(next);
		};
		const container = document.createElement('div');
		container.innerHTML = '<div data-radiant-jsx-bind-0="bool:inert" inert>x</div>';
		const element = container.querySelector('div');

		createRoot(container).hydrate(jsx('div', { 'bool:inert': inertSignal, children: 'x' }));
		expect(container.querySelector('div')).toBe(element);
		expect(element?.getAttribute('inert')).toBe('');

		set(false);
		expect(element?.hasAttribute('inert')).toBe(false);

		set(true);
		expect(element?.getAttribute('inert')).toBe('');

		set(null);
		expect(element?.hasAttribute('inert')).toBe(false);
	});

	test('keyed rows keep their nodes and order when new keys are prepended, interleaved and appended', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const view = (keys: number[]) =>
			jsx('ul', { children: keys.map((key) => jsx('li', { key, children: String(key) })) });
		const items = () => [...container.querySelectorAll('li')];

		root.render(view([3, 5]));
		const [three, five] = items();

		root.render(view([1, 2, 3, 4, 5, 6]));
		expect(items().map((item) => item.textContent)).toEqual(['1', '2', '3', '4', '5', '6']);
		expect(items()[2]).toBe(three);
		expect(items()[4]).toBe(five);

		root.render(view([6, 0, 5, 3]));
		expect(items().map((item) => item.textContent)).toEqual(['6', '0', '5', '3']);
		expect(items()[2]).toBe(five);
		expect(items()[3]).toBe(three);
	});

	test('swapping two keyed rows moves only those two rows', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		document.body.append(container);
		const root = createRoot(container);
		const view = (keys: number[]) =>
			jsx('table', {
				children: jsx('tbody', { children: keys.map((key) => jsx('tr', { key, children: String(key) })) }),
			});
		const keys = Array.from({ length: 1000 }, (_, index) => index);

		root.render(view(keys));
		const tbody = container.querySelector('tbody')!;
		const second = tbody.children[1];
		const nearLast = tbody.children[998];
		const swapped = keys.slice();
		[swapped[1], swapped[998]] = [swapped[998]!, swapped[1]!];

		const movedRows = new Set<Node>();
		const observer = new MutationObserver((records) => {
			for (const record of records)
				for (const node of record.addedNodes) if (node instanceof HTMLTableRowElement) movedRows.add(node);
		});
		observer.observe(tbody, { childList: true });
		root.render(view(swapped));
		observer
			.takeRecords()
			.forEach((record) =>
				record.addedNodes.forEach((node) => node instanceof HTMLTableRowElement && movedRows.add(node)),
			);
		observer.disconnect();

		expect([...tbody.children].map((row) => row.textContent)).toEqual(swapped.map(String));
		expect(tbody.children[1]).toBe(nearLast);
		expect(tbody.children[998]).toBe(second);
		expect(movedRows.size).toBeLessThanOrEqual(2);
		root.unmount();
		container.remove();
	});

	test('keyed rows keep their nodes and order through reversals and random reorders', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const view = (keys: number[]) =>
			jsx('ul', { children: keys.map((key) => jsx('li', { key, children: String(key) })) });
		const nodesByKey = new Map<string, Element>();
		let seed = 7;
		const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
		let keys = Array.from({ length: 40 }, (_, index) => index);

		const renderAndCheck = (next: number[]) => {
			root.render(view(next));
			const items = [...container.querySelectorAll('li')];
			expect(items.map((item) => item.textContent)).toEqual(next.map(String));
			for (const item of items) {
				const known = nodesByKey.get(item.textContent!);
				if (known) expect(item).toBe(known);
				nodesByKey.set(item.textContent!, item);
			}
		};

		renderAndCheck(keys);
		renderAndCheck((keys = keys.slice().reverse()));
		for (let round = 0; round < 25; round += 1) {
			const next = keys.filter(() => random() > 0.15);
			for (let index = next.length - 1; index > 0; index -= 1) {
				const other = Math.floor(random() * (index + 1));
				[next[index], next[other]] = [next[other]!, next[index]!];
			}
			if (random() > 0.5) next.splice(Math.floor(random() * next.length), 0, 100 + round);
			renderAndCheck((keys = next));
		}
	});

	test('a duplicate key renders once, at its first position', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const view = (entries: [number, string][]) =>
			jsx('ul', { children: entries.map(([key, label]) => jsx('li', { key, children: label })) });

		root.render(
			view([
				[1, 'a'],
				[2, 'b'],
				[1, 'c'],
			]),
		);
		expect([...container.querySelectorAll('li')].map((item) => item.textContent)).toEqual(['a', 'b']);
	});

	test('creating and appending keyed rows removes no nodes', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const view = (keys: number[]) =>
			jsx('ul', { children: keys.map((key) => jsx('li', { key, children: String(key) })) });

		root.render(view([]));
		const list = container.querySelector('ul')!;
		const observer = new MutationObserver(() => undefined);
		observer.observe(list, { childList: true, subtree: true });

		root.render(view([1, 2, 3]));
		root.render(view([1, 2, 3, 4, 5, 6]));
		const removed = observer.takeRecords().reduce((count, record) => count + record.removedNodes.length, 0);
		observer.disconnect();

		expect([...list.querySelectorAll('li')].map((item) => item.textContent)).toEqual([
			'1',
			'2',
			'3',
			'4',
			'5',
			'6',
		]);
		expect(removed).toBe(0);
	});

	test('an element keeps its node while only its values change, and keeps it when its attributes change, and remounts when its children or tag change', async () => {
		const [{ jsx, jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const current = () => container.firstElementChild!;

		root.render(jsx('div', { id: 'a', hidden: false, children: 'x' }));
		const first = current();
		root.render(jsx('div', { id: 'b', hidden: true, children: 'y' }));
		expect(current()).toBe(first);
		expect(current().id).toBe('b');

		root.render(jsx('div', { title: 'b', children: 'y' }));
		expect(current()).toBe(first);
		expect(current().hasAttribute('id')).toBe(false);
		const withTitle = current();
		root.render(jsxs('div', { title: 'b', children: ['y', 'z'] }));
		expect(current()).not.toBe(withTitle);
		const withTwoChildren = current();
		root.render(jsxs('section', { title: 'b', children: ['y', 'z'] }));
		expect(current()).not.toBe(withTwoChildren);
		expect(current().localName).toBe('section');
	});

	test('a transported template with static text, an attribute and a child renders and updates', async () => {
		const [{ createRoot }, { toTemplateResultLike }] = await Promise.all([
			loadJsxModule(),
			loadModule<typeof import('../src/types/renderable-guards.ts')>('../src/types/renderable-guards.ts'),
		]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const view = (title: string, name: string) =>
			toTemplateResultLike({ strings: ['<p title=', '>Hello ', '!</p>'], values: [title, name] });

		root.render(view('greeting', 'Ada'));
		const paragraph = container.querySelector('p')!;
		expect(paragraph.outerHTML).toBe('<p title="greeting">Hello Ada!</p>');

		root.render(view('welcome', 'Grace'));
		expect(container.querySelector('p')).toBe(paragraph);
		expect(paragraph.outerHTML).toBe('<p title="welcome">Hello Grace!</p>');
	});

	test('a prop: binding reaches the element setter exactly once when rows hold a signal child', async () => {
		const [{ jsx, jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		let setterCalls = 0;
		class CountingRow extends HTMLElement {
			set rowId(_value: number) {
				setterCalls += 1;
			}
		}
		customElements.define('counting-row-prop', CountingRow);
		const label = (text: string) => ({ get: () => text, subscribe: () => () => undefined });
		const container = document.createElement('div');
		document.body.append(container);
		const root = createRoot(container);

		root.render(
			jsx('div', {
				children: Array.from({ length: 50 }, (_, index) =>
					jsxs('counting-row-prop', { key: index, 'prop:rowId': index, children: [label(`row ${index}`)] }),
				),
			}),
		);

		expect(container.querySelectorAll('counting-row-prop')).toHaveLength(50);
		expect(container.textContent).toContain('row 49');
		expect(setterCalls).toBe(50);
		root.unmount();
		container.remove();
	});

	test('creating JSX inside a computed does not subscribe it to attribute signals', async () => {
		const [{ jsx }, { computed, state }] = await Promise.all([loadJsxRuntime(), import('@ecopages/signals')]);
		const className = state('a');
		const title = state('t');
		let runs = 0;
		const row = computed(() => {
			runs += 1;
			return jsx('tr', { 'attr:class': className, title, 'data-x': className });
		});

		row.get();
		className.set('b');
		title.set('u');
		row.get();

		expect(runs).toBe(1);
	});

	test('native elements use one marker between adjacent slots and none at their edges; custom elements keep full markers', async () => {
		const [{ jsx, jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const emptyTextCount = (element: Element) =>
			[...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE && node.textContent === '')
				.length;

		root.render(
			jsxs('section', {
				children: [
					jsx('p', { children: 'only' }),
					jsxs('div', { children: ['a', 'b', 'c'] }),
					jsxs('demo-markers', { children: ['a', 'b'] }),
				],
			}),
		);

		expect(emptyTextCount(container.querySelector('p')!)).toBe(0);
		expect(emptyTextCount(container.querySelector('div')!)).toBe(2);
		expect(emptyTextCount(container.querySelector('demo-markers')!)).toBe(4);
		expect(container.querySelector('div')!.textContent).toBe('abc');
	});

	test('slots at every position switch between text, a template, a keyed list, nodes and nothing', async () => {
		const [{ jsx, jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const shapes = [
			(tag: string) => `${tag}-text`,
			(tag: string) => jsx('b', { children: tag }),
			(tag: string) => [1, 2, 3].map((key) => jsx('i', { key, children: `${tag}${key}` })),
			(tag: string) => [3, 1].map((key) => jsx('i', { key, children: `${tag}${key}` })),
			(tag: string) => Object.assign(document.createElement('u'), { textContent: tag }),
			() => null,
		];
		const expected = (shape: number, tag: string) =>
			[
				`${tag}-text`,
				`<b>${tag}</b>`,
				`<i>${tag}1</i><i>${tag}2</i><i>${tag}3</i>`,
				`<i>${tag}3</i><i>${tag}1</i>`,
				`<u>${tag}</u>`,
				'',
			][shape]!;

		for (let first = 0; first < shapes.length; first += 1) {
			for (const offset of [0, 2, 3]) {
				const middle = (first + offset) % shapes.length;
				const last = (first + offset + 1) % shapes.length;
				root.render(
					jsxs('article', {
						children: [
							jsx('p', { children: shapes[first]!('p') }),
							jsxs('div', { children: [shapes[first]!('x'), shapes[middle]!('y'), shapes[last]!('z')] }),
						],
					}),
				);
				expect(container.querySelector('p')!.innerHTML).toBe(expected(first, 'p'));
				expect(container.querySelector('div')!.innerHTML).toBe(
					`${expected(first, 'x')}${expected(middle, 'y')}${expected(last, 'z')}`,
				);
			}
		}
	});

	test('keyed single-element rows keep their nodes and handle content that changes shape or becomes a mixed list', async () => {
		const [{ jsx, jsxs, Fragment }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const render = (children: unknown[]) => root.render(jsx('ul', { children }));
		const html = () => container.querySelector('ul')!.innerHTML;
		const row = (key: number, label: string) => jsx('li', { key, children: label });

		render([row(1, 'a'), row(2, 'b'), row(3, 'c')]);
		const [first, second, third] = [...container.querySelectorAll('li')];
		expect(html()).toBe('<li>a</li><li>b</li><li>c</li>');

		render([row(3, 'c2'), row(1, 'a'), row(2, 'b')]);
		expect(html()).toBe('<li>c2</li><li>a</li><li>b</li>');
		expect([...container.querySelectorAll('li')]).toEqual([third, first, second]);

		render([
			row(3, 'c2'),
			jsx('b', { key: 1, children: 'x' }),
			jsxs(Fragment, { key: 2, children: [jsx('i', { children: 'y' }), jsx('i', { children: 'z' })] }),
		]);
		expect(html()).toBe('<li>c2</li><b>x</b><i>y</i><i>z</i>');
		expect(container.querySelector('li')).toBe(third);

		render([row(3, 'c3'), 'loose text', row(4, 'd')]);
		expect(html()).toBe('<li>c3</li>loose text<li>d</li>');
		expect(container.querySelector('li')).toBe(third);

		render([row(4, 'd'), row(3, 'c3')]);
		expect(html()).toBe('<li>d</li><li>c3</li>');

		render([]);
		expect(html()).toBe('');
	});

	test('signal-like attribute values patch attributes without rerendering the parent tree', async () => {
		const [{ jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const statusSubscribers = new Set<(value: string) => void>();
		const loadingSubscribers = new Set<(value: boolean) => void>();
		let status = 'idle';
		let loading = false;
		const statusSignal = {
			get: () => status,
			subscribe: (notify: (value: string) => void) => {
				statusSubscribers.add(notify);
				return () => {
					statusSubscribers.delete(notify);
				};
			},
		};
		const loadingSignal = {
			get: () => loading,
			subscribe: (notify: (value: boolean) => void) => {
				loadingSubscribers.add(notify);
				return () => {
					loadingSubscribers.delete(notify);
				};
			},
		};

		root.render(
			jsxs('button', {
				class: 'fetch-button',
				'aria-busy': loadingSignal,
				data: { status: statusSignal },
				disabled: loadingSignal,
				children: ['Fetch'],
			}),
		);

		const button = container.querySelector('button');
		expect(button?.getAttribute('data-status')).toBe('idle');
		expect(button?.hasAttribute('disabled')).toBe(false);

		const mutations: MutationRecord[] = [];
		const observer = new MutationObserver((records) => {
			mutations.push(...records);
		});

		observer.observe(container, {
			attributes: true,
			childList: true,
			subtree: true,
		});

		status = 'loading';
		loading = true;

		for (const subscriber of statusSubscribers) {
			subscriber(status);
		}

		for (const subscriber of loadingSubscribers) {
			subscriber(loading);
		}

		await Promise.resolve();
		observer.disconnect();

		expect(button?.getAttribute('data-status')).toBe('loading');
		expect(button?.getAttribute('aria-busy')).toBe('true');
		expect(button?.hasAttribute('disabled')).toBe(true);
		expect(mutations.filter((mutation) => mutation.type === 'childList')).toHaveLength(0);
		expect(mutations.filter((mutation) => mutation.type === 'attributes').length).toBeGreaterThanOrEqual(2);
	});

	test('stale child subscription callbacks are ignored after reactive rebind', async () => {
		const [{ jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		let firstValue = 'alpha';
		let secondValue = 'beta';
		let firstNotify: ((value: string) => void) | undefined;
		let secondNotify: ((value: string) => void) | undefined;
		let firstUnsubscribeCount = 0;
		let secondUnsubscribeCount = 0;
		const firstSignal = {
			get: () => firstValue,
			subscribe: (notify: (value: string) => void) => {
				firstNotify = notify;
				return () => {
					firstUnsubscribeCount += 1;
				};
			},
		};
		const secondSignal = {
			get: () => secondValue,
			subscribe: (notify: (value: string) => void) => {
				secondNotify = notify;
				return () => {
					secondUnsubscribeCount += 1;
				};
			},
		};

		root.render(
			jsxs('p', {
				children: ['Value: ', firstSignal],
			}),
		);
		expect(container.innerHTML).toBe('<p>Value: alpha</p>');

		root.render(
			jsxs('p', {
				children: ['Value: ', secondSignal],
			}),
		);

		expect(container.innerHTML).toBe('<p>Value: beta</p>');
		expect(firstUnsubscribeCount).toBe(1);
		expect(secondUnsubscribeCount).toBe(0);

		firstNotify?.('stale');
		await Promise.resolve();
		expect(container.innerHTML).toBe('<p>Value: beta</p>');

		secondValue = 'gamma';
		secondNotify?.(secondValue);
		await Promise.resolve();
		expect(container.innerHTML).toBe('<p>Value: gamma</p>');
	});

	test('stale attribute subscription callbacks are ignored after reactive rebind', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		let firstStatus = 'idle';
		let secondStatus = 'loading';
		let firstNotify: ((value: string) => void) | undefined;
		let secondNotify: ((value: string) => void) | undefined;
		let firstUnsubscribeCount = 0;
		const firstSignal = {
			get: () => firstStatus,
			subscribe: (notify: (value: string) => void) => {
				firstNotify = notify;
				return () => {
					firstUnsubscribeCount += 1;
				};
			},
		};
		const secondSignal = {
			get: () => secondStatus,
			subscribe: (notify: (value: string) => void) => {
				secondNotify = notify;
				return () => undefined;
			},
		};

		root.render(
			jsx('button', {
				data: { status: firstSignal },
				children: 'Fetch',
			}),
		);
		expect(container.querySelector('button')?.getAttribute('data-status')).toBe('idle');

		root.render(
			jsx('button', {
				data: { status: secondSignal },
				children: 'Fetch',
			}),
		);

		const button = container.querySelector('button');
		expect(button?.getAttribute('data-status')).toBe('loading');
		expect(firstUnsubscribeCount).toBe(1);

		firstNotify?.('stale');
		await Promise.resolve();
		expect(button?.getAttribute('data-status')).toBe('loading');

		secondStatus = 'ready';
		secondNotify?.(secondStatus);
		await Promise.resolve();
		expect(button?.getAttribute('data-status')).toBe('ready');
	});

	test('keyed reactive children move without resubscribing nested owners', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);

		const createSignalSource = (initialValue: string) => {
			let value = initialValue;
			let subscribeCount = 0;
			let unsubscribeCount = 0;
			const subscribers = new Set<(nextValue: string) => void>();

			return {
				counts: () => ({ subscribeCount, unsubscribeCount }),
				signal: {
					get: () => value,
					subscribe: (notify: (nextValue: string) => void) => {
						subscribeCount += 1;
						subscribers.add(notify);

						return () => {
							unsubscribeCount += 1;
							subscribers.delete(notify);
						};
					},
				},
				set: (nextValue: string) => {
					value = nextValue;

					for (const subscriber of subscribers) {
						subscriber(nextValue);
					}
				},
			};
		};

		const sources = new Map([
			['alpha', createSignalSource('A')],
			['beta', createSignalSource('B')],
		]);

		const renderList = (order: string[]) =>
			jsx('ul', {
				children: order.map((key) =>
					jsx('li', {
						children: sources.get(key)?.signal,
						key,
					}),
				),
			});

		root.render(renderList(['alpha', 'beta']));

		const initialItems = Array.from(container.querySelectorAll('li'));
		expect(initialItems.map((item) => item.textContent)).toEqual(['A', 'B']);

		root.render(renderList(['beta', 'alpha']));

		const movedItems = Array.from(container.querySelectorAll('li'));
		expect(movedItems.map((item) => item.textContent)).toEqual(['B', 'A']);
		expect(movedItems[0]).toBe(initialItems[1]);
		expect(movedItems[1]).toBe(initialItems[0]);
		expect(sources.get('alpha')?.counts()).toEqual({ subscribeCount: 1, unsubscribeCount: 0 });
		expect(sources.get('beta')?.counts()).toEqual({ subscribeCount: 1, unsubscribeCount: 0 });

		sources.get('alpha')?.set('A2');
		await Promise.resolve();
		expect(Array.from(container.querySelectorAll('li')).map((item) => item.textContent)).toEqual(['B', 'A2']);
	});

	test('rerender preserves focus without calling setSelectionRange on checkbox inputs', async () => {
		const [{ jsxs }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		document.body.appendChild(container);
		const root = createRoot(container);

		const renderForm = (checked: boolean) =>
			jsxs('label', {
				children: [
					jsxs('span', {
						children: ['Checked: ', checked ? 'yes' : 'no'],
					}),
					jsxs('input', {
						type: 'checkbox',
						checked,
					}),
				],
			});

		root.render(renderForm(false));

		const checkbox = container.querySelector('input');
		checkbox?.focus();

		expect(() => {
			root.render(renderForm(true));
		}).not.toThrow();
		expect((container.querySelector('input') as HTMLInputElement | null)?.checked).toBe(true);
	});

	test('a reactive value rendered at the root stays subscribed and patches in place', async () => {
		const [{ createSubscribableJsxValue }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const subscribers = new Set<(value: string) => void>();
		let label = 'first';
		const boundLabel = createSubscribableJsxValue({
			getValue: () => label,
			subscribe: (notify) => {
				subscribers.add(notify);
				return () => {
					subscribers.delete(notify);
				};
			},
		});

		root.render(boundLabel);

		expect(container.textContent).toBe('first');
		expect(subscribers.size).toBe(1);

		label = 'second';

		for (const subscriber of subscribers) {
			subscriber(label);
		}

		expect(container.textContent).toBe('second');

		root.unmount();

		expect(subscribers.size).toBe(0);
	});

	test('a reactive template rendered at the root drives updates without a wrapping element', async () => {
		const [{ createSubscribableJsxValue, jsxs }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
		]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const subscribers = new Set<(value: number) => void>();
		let count = 1;
		const boundView = createSubscribableJsxValue({
			getValue: () => count,
			subscribe: (notify) => {
				subscribers.add(notify);
				return () => {
					subscribers.delete(notify);
				};
			},
		}).map((value) => jsxs('p', { class: 'count', children: ['Count: ', value] }));

		root.render(boundView);

		expect(container.innerHTML).toBe('<p class="count">Count: 1</p>');

		const mountedParagraph = container.querySelector('p');
		count = 2;

		for (const subscriber of subscribers) {
			subscriber(count);
		}

		expect(container.innerHTML).toBe('<p class="count">Count: 2</p>');
		// The template shape is stable, so the root patches the existing element
		// rather than replacing the subtree.
		expect(container.querySelector('p')).toBe(mountedParagraph);
	});

	test('root renders reconcile keyed lists in place instead of rebuilding them', async () => {
		const [{ jsx }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const renderList = (keys: readonly string[]) => keys.map((key) => jsx('li', { children: key }, key));

		root.render(renderList(['a', 'b', 'c']));

		const initialItems = new Map(
			Array.from(container.querySelectorAll('li'), (item) => [item.textContent, item] as const),
		);

		root.render(renderList(['c', 'a', 'b']));

		expect(Array.from(container.querySelectorAll('li'), (item) => item.textContent)).toEqual(['c', 'a', 'b']);

		for (const [key, item] of initialItems) {
			expect(container.querySelector('li:nth-child(' + (['c', 'a', 'b'].indexOf(key!) + 1) + ')')).toBe(item);
		}
	});

	test('map derives a record lookup and patches only the text node without rerendering', async () => {
		const [{ createSubscribableJsxValue, jsxs }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
		]);
		const container = document.createElement('div');
		const root = createRoot(container);
		const THEME_CONFIG = {
			light: { label: 'Light', icon: 'sun' },
			dark: { label: 'Dark', icon: 'moon' },
		} as const;
		type ThemeKey = keyof typeof THEME_CONFIG;
		const subscribers = new Set<(value: ThemeKey) => void>();
		let preference: ThemeKey = 'light';
		const boundPreference = createSubscribableJsxValue({
			getValue: () => preference,
			subscribe: (notify) => {
				subscribers.add(notify);
				return () => {
					subscribers.delete(notify);
				};
			},
		});
		const themeLabel = boundPreference.map((p) => THEME_CONFIG[p].label);

		root.render(jsxs('p', { children: ['Theme: ', themeLabel] }));
		expect(container.innerHTML).toBe('<p>Theme: Light</p>');

		const mutations: MutationRecord[] = [];
		const observer = new MutationObserver((records) => {
			mutations.push(...records);
		});

		observer.observe(container, {
			characterData: true,
			characterDataOldValue: true,
			childList: true,
			subtree: true,
		});

		preference = 'dark';

		for (const subscriber of subscribers) {
			subscriber(preference);
		}

		await Promise.resolve();
		observer.disconnect();

		expect(container.innerHTML).toBe('<p>Theme: Dark</p>');
		expect(mutations.filter((mutation) => mutation.type === 'childList')).toHaveLength(0);
		expect(mutations.filter((mutation) => mutation.type === 'characterData')).toHaveLength(1);
		expect(mutations.find((mutation) => mutation.type === 'characterData')?.oldValue).toBe('Light');
	});

	test('map projects an object prop key and patches on whole-object replacement', async () => {
		const [{ createSubscribableJsxValue, jsxs }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
		]);
		const container = document.createElement('div');
		const root = createRoot(container);
		type ConfigValue = { label: string };
		const subscribers = new Set<(value: import('../src/jsx-runtime.ts').JsxRenderable) => void>();
		let config: unknown = { label: 'Hello' };
		const boundConfig = createSubscribableJsxValue<import('../src/jsx-runtime.ts').JsxRenderable>({
			getValue: () => config as import('../src/jsx-runtime.ts').JsxRenderable,
			subscribe: (notify) => {
				subscribers.add(notify);
				return () => {
					subscribers.delete(notify);
				};
			},
		});
		const configLabel = boundConfig.map((c) => (c as unknown as ConfigValue).label);

		root.render(jsxs('p', { children: ['Config: ', configLabel] }));
		expect(container.innerHTML).toBe('<p>Config: Hello</p>');

		const mutations: MutationRecord[] = [];
		const observer = new MutationObserver((records) => {
			mutations.push(...records);
		});

		observer.observe(container, {
			characterData: true,
			characterDataOldValue: true,
			childList: true,
			subtree: true,
		});

		config = { label: 'Next' };

		for (const subscriber of subscribers) {
			subscriber(config as import('../src/jsx-runtime.ts').JsxRenderable);
		}

		await Promise.resolve();
		observer.disconnect();

		expect(container.innerHTML).toBe('<p>Config: Next</p>');
		expect(mutations.filter((mutation) => mutation.type === 'childList')).toHaveLength(0);
		expect(mutations.filter((mutation) => mutation.type === 'characterData')).toHaveLength(1);
		expect(mutations.find((mutation) => mutation.type === 'characterData')?.oldValue).toBe('Hello');
	});

	test('mapSubscribable derives over a signal-like source and patches in place', async () => {
		const [{ jsxs, mapSubscribable }, { createRoot }] = await Promise.all([loadJsxRuntime(), loadJsxModule()]);
		const { state } = await import('@ecopages/signals');
		const container = document.createElement('div');
		const root = createRoot(container);
		const countSignal = state(3);
		const doubled = mapSubscribable(countSignal, (value) => value * 2);

		root.render(jsxs('p', { children: ['Double: ', doubled] }));
		expect(container.innerHTML).toBe('<p>Double: 6</p>');

		countSignal.set(5);

		await Promise.resolve();
		expect(container.innerHTML).toBe('<p>Double: 10</p>');
	});

	test('a derived binding created once reuses its live subscription across re-renders', async () => {
		const [{ createSubscribableJsxValue, jsxs }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
		]);
		const container = document.createElement('div');
		const root = createRoot(container);
		let subscribeCount = 0;
		let unsubscribeCount = 0;
		const subscribers = new Set<(value: number) => void>();
		let count = 1;
		const boundCount = createSubscribableJsxValue({
			getValue: () => count,
			subscribe: (notify) => {
				subscribeCount += 1;
				subscribers.add(notify);
				return () => {
					unsubscribeCount += 1;
					subscribers.delete(notify);
				};
			},
		});
		const doubled = boundCount.map((value) => value * 2);

		const render = () => root.render(jsxs('p', { children: ['Double: ', doubled] }));
		render();
		expect(container.innerHTML).toBe('<p>Double: 2</p>');
		render();
		expect(container.innerHTML).toBe('<p>Double: 2</p>');
		expect(subscribeCount).toBe(1);
		expect(unsubscribeCount).toBe(0);

		count = 4;

		for (const subscriber of subscribers) {
			subscriber(count);
		}

		await Promise.resolve();
		expect(container.innerHTML).toBe('<p>Double: 8</p>');
	});

	test('proxy member access derives an object prop and patches on whole-object replacement', async () => {
		const [{ createSubscribableJsxValue, jsxs }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
		]);
		const container = document.createElement('div');
		const root = createRoot(container);
		type ConfigValue = { label: string };
		const subscribers = new Set<(value: import('../src/jsx-runtime.ts').JsxRenderable) => void>();
		let config: unknown = { label: 'Hello' };
		const boundConfig = createSubscribableJsxValue<import('../src/jsx-runtime.ts').JsxRenderable>({
			getValue: () => config as import('../src/jsx-runtime.ts').JsxRenderable,
			subscribe: (notify) => {
				subscribers.add(notify);
				return () => {
					subscribers.delete(notify);
				};
			},
		});
		const configLabel = (boundConfig as unknown as ConfigValue).label;

		root.render(jsxs('p', { children: ['Config: ', configLabel] }));
		expect(container.innerHTML).toBe('<p>Config: Hello</p>');

		const mutations: MutationRecord[] = [];
		const observer = new MutationObserver((records) => {
			mutations.push(...records);
		});

		observer.observe(container, {
			characterData: true,
			characterDataOldValue: true,
			childList: true,
			subtree: true,
		});

		config = { label: 'Next' };

		for (const subscriber of subscribers) {
			subscriber(config as import('../src/jsx-runtime.ts').JsxRenderable);
		}

		await Promise.resolve();
		observer.disconnect();

		expect(container.innerHTML).toBe('<p>Config: Next</p>');
		expect(mutations.filter((mutation) => mutation.type === 'childList')).toHaveLength(0);
		expect(mutations.filter((mutation) => mutation.type === 'characterData')).toHaveLength(1);
		expect(mutations.find((mutation) => mutation.type === 'characterData')?.oldValue).toBe('Hello');
	});

	test('proxy member access supports chained keys via repeated map delegation', async () => {
		const [{ createSubscribableJsxValue, jsxs }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
		]);
		const container = document.createElement('div');
		const root = createRoot(container);
		type ThemeValue = { label: string };
		type ConfigValue = { theme: ThemeValue };
		const subscribers = new Set<(value: import('../src/jsx-runtime.ts').JsxRenderable) => void>();
		let config: unknown = { theme: { label: 'Hello' } };
		const boundConfig = createSubscribableJsxValue<import('../src/jsx-runtime.ts').JsxRenderable>({
			getValue: () => config as import('../src/jsx-runtime.ts').JsxRenderable,
			subscribe: (notify) => {
				subscribers.add(notify);
				return () => {
					subscribers.delete(notify);
				};
			},
		});
		const themeLabel = (boundConfig as unknown as ConfigValue).theme.label;

		root.render(jsxs('p', { children: ['Theme: ', themeLabel] }));
		expect(container.innerHTML).toBe('<p>Theme: Hello</p>');

		config = { theme: { label: 'Next' } };

		for (const subscriber of subscribers) {
			subscriber(config as import('../src/jsx-runtime.ts').JsxRenderable);
		}

		await Promise.resolve();
		expect(container.innerHTML).toBe('<p>Theme: Next</p>');
	});

	test('serializes reactive object style bindings to the style attribute and updates in place', async () => {
		const [{ createSubscribableJsxValue, jsx }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
		]);
		const { state } = await import('@ecopages/signals');
		const container = document.createElement('div');
		const root = createRoot(container);
		const subscribers = new Set<(value: Record<string, string>) => void>();
		let styleObject: Record<string, string> = { color: 'tomato' };
		const boundStyle = createSubscribableJsxValue({
			getValue: () => styleObject,
			subscribe: (notify) => {
				subscribers.add(notify);
				return () => {
					subscribers.delete(notify);
				};
			},
		});
		const signalStyle = state<Record<string, string>>({ backgroundColor: 'navy' });

		root.render(jsx('div', { id: 'sub', style: boundStyle }));
		const subHost = container.querySelector('#sub') as HTMLDivElement;
		expect(subHost.getAttribute('style')).toBe('color: tomato');

		styleObject = { color: 'green', paddingInline: '8px' };
		for (const subscriber of subscribers) {
			subscriber(styleObject);
		}
		await Promise.resolve();
		expect(subHost.getAttribute('style')).toBe('color: green; padding-inline: 8px');

		root.render(jsx('div', { id: 'sig', style: signalStyle }));
		const sigHost = container.querySelector('#sig') as HTMLDivElement;
		expect(sigHost.getAttribute('style')).toBe('background-color: navy');

		signalStyle.set({ backgroundColor: 'maroon', marginTop: '4px' });
		await Promise.resolve();
		expect(sigHost.getAttribute('style')).toBe('background-color: maroon; margin-top: 4px');
	});

	test('lifecycle matrix: mount or hydrate, then update or replace, then unmount', async () => {
		const [{ createSubscribableJsxValue, Fragment, jsx, jsxs }, { createRoot }] = await Promise.all([
			loadJsxRuntime(),
			loadJsxModule(),
		]);

		const templateView = (label: string) => jsx('p', { id: 'item', children: label });
		const fragmentView = (label: string) =>
			jsxs(Fragment, {
				children: [jsx('span', { id: 'left', children: label }), jsx('span', { id: 'right', children: 'ok' })],
			});

		const container = document.createElement('div');
		const root = createRoot(container);

		root.render(templateView('alpha'));
		expect(container.querySelector('#item')?.textContent).toBe('alpha');
		root.render(templateView('beta'));
		expect(container.querySelector('#item')?.textContent).toBe('beta');
		root.unmount();
		expect(container.childNodes).toHaveLength(0);

		root.render(fragmentView('one'));
		expect(container.querySelector('#left')?.textContent).toBe('one');
		root.render(fragmentView('two'));
		expect(container.querySelector('#left')?.textContent).toBe('two');
		root.unmount();
		expect(container.childNodes).toHaveLength(0);

		const subscribers = new Set<(value: string) => void>();
		let label = 'idle';
		const boundLabel = createSubscribableJsxValue({
			getValue: () => label,
			subscribe: (notify) => {
				subscribers.add(notify);
				return () => {
					subscribers.delete(notify);
				};
			},
		});
		root.render(boundLabel);
		expect(container.textContent).toBe('idle');
		expect(subscribers.size).toBe(1);
		label = 'busy';
		for (const subscriber of subscribers) {
			subscriber(label);
		}
		await Promise.resolve();
		expect(container.textContent).toBe('busy');
		root.unmount();
		expect(subscribers.size).toBe(0);

		container.innerHTML = HYDRATE_METRIC_HTML;
		root.hydrate(jsxs('p', { class: 'component-metric', children: ['Count: ', 15] }));
		expect(container.querySelector('p')?.textContent).toBe('Count: 15');
		root.render(jsxs('p', { class: 'component-metric', children: ['Count: ', 16] }));
		expect(container.querySelector('p')?.textContent).toBe('Count: 16');
		root.unmount();
		expect(container.childNodes).toHaveLength(0);

		container.innerHTML = HYDRATE_FRAGMENT_COUNTER_HTML;
		root.hydrate(
			jsxs(Fragment, {
				children: [
					jsx('button', { id: 'dec', children: '-' }),
					jsx('span', { id: 'metric', children: '2' }),
					jsx('button', { id: 'inc', children: '+' }),
				],
			}),
		);
		expect(container.querySelector('#metric')?.textContent).toBe('2');
		root.render(
			jsxs(Fragment, {
				children: [
					jsx('button', { id: 'dec', children: '-' }),
					jsx('span', { id: 'metric', children: '3' }),
					jsx('button', { id: 'inc', children: '+' }),
				],
			}),
		);
		expect(container.querySelector('#metric')?.textContent).toBe('3');
		root.unmount();
		expect(container.childNodes).toHaveLength(0);
	});

	test.each([undefined, null, false])(
		'leaves nodes added by others in an element that keeps rendering %s',
		async (empty) => {
			const { createRoot } = await loadJsxModule();
			const { jsx } = await loadJsxRuntime();
			const container = document.body.appendChild(document.createElement('div'));
			const root = createRoot(container);
			const view = (content: unknown) => jsx('div', { id: 'box', children: content as JsxRenderable });
			root.render(view(empty));
			const box = container.querySelector('#box')!;
			const added = box.appendChild(document.createElement('b'));

			root.render(view(empty));

			expect(added.parentNode).toBe(box);

			root.render(view('mine'));
			expect(box.textContent).toBe('mine');
			root.render(view(empty));
			expect(box.textContent).toBe('');
			root.unmount();
			container.remove();
		},
	);

	test('keeps the element of a keyed component that passes its props through another one, key included', async () => {
		const { jsx } = await loadJsxRuntime();
		const { createRoot } = await loadJsxModule();
		const Item = (props: Record<string, unknown>) => jsx('li', props);
		const Row = (props: Record<string, unknown>) => jsx(Item, props);
		const target = document.createElement('ul');
		const root = createRoot(target);
		const render = (...names: string[]) =>
			root.render(names.map((name) => jsx(Row, { children: name, title: names.join() }, name)) as JsxRenderable);

		render('a', 'b');
		const [, b] = target.children;
		render('b');
		expect(target.children).toHaveLength(1);
		expect(target.firstElementChild).toBe(b);
		expect(b?.getAttribute('title')).toBe('b');
	});
});
