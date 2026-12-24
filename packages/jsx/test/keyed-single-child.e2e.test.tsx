import { afterEach, describe, expect, test, vi } from 'vitest';
import { createRoot, type JsxRenderable } from '../src/index.ts';
import { Fragment, jsx } from '../src/jsx-runtime.ts';
import { renderToString } from '../src/server.ts';

type Props = Record<string, unknown>;

const Field = (props: Props) => jsx('input', props);
const Wrapped = (props: Props) => jsx(Field, props);
const Keyless = ({ title }: Props) => jsx('input', { title });
const Slot = (props: Props) => props.children as JsxRenderable;

/** A signal whose value can be a keyed element. */
function signal<Value>(initial: Value) {
	let value = initial;
	const listeners = new Set<(value: Value) => void>();
	return {
		listeners,
		get: () => value,
		set(next: Value) {
			value = next;
			for (const listener of listeners) listener(next);
		},
		subscribe(listener: (value: Value) => void) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
	};
}

describe('a key on a single child', () => {
	afterEach(() => document.body.replaceChildren());

	function mount() {
		const container = document.createElement('div');
		document.body.append(container);
		const root = createRoot(container);
		return {
			container,
			root,
			input: () => container.querySelector('input')!,
			render: (child: unknown) => root.render(jsx('form', { children: child })),
		};
	}

	const elements = [
		['an element', 'input'],
		['a component', Field],
		['a component that passes its key on', Wrapped],
	] as const;

	test.each([
		['NaN, as from Number(undefined)', NaN, NaN],
		['0 and -0', 0, -0],
	])('counts %s as the same key', (_, before, after) => {
		const { input, render } = mount();
		render(jsx(Keyless, { title: 'one' }, before));
		const first = input();
		first.focus();
		first.value = 'Half a dra';

		for (const type of [Keyless, Field, Wrapped]) {
			render(jsx(type, { title: 'two' }, after));
			expect(input()).toBe(first);
			expect(document.activeElement).toBe(first);
			expect(first.value).toBe('Half a dra');
			expect(first.title).toBe('two');
		}
	});

	test('counts 1 and "1" as different keys', () => {
		const { input, render } = mount();
		render(jsx(Field, {}, 1));
		const first = input();
		render(jsx(Field, {}, '1'));
		expect(input()).not.toBe(first);
	});

	describe.each(elements)('%s', (_, type) => {
		const view = (props: Props, key?: string) => jsx(type as typeof Field, props, key);

		test('keeps the element, its focus and its text while the key stays', () => {
			const { input, render } = mount();
			render(view({ title: 'one' }, 'ada'));
			const first = input();
			first.focus();
			first.value = 'Half a dra';
			first.setSelectionRange(2, 4);
			render(view({ title: 'two', 'aria-invalid': 'true' }, 'ada'));

			expect(input()).toBe(first);
			expect(document.activeElement).toBe(first);
			expect([first.value, first.selectionStart, first.selectionEnd]).toEqual(['Half a dra', 2, 4]);
			expect(first.title).toBe('two');
		});

		test('gives a new element when the key changes, is added or is removed', () => {
			const { container, input, render } = mount();
			render(view({}, 'ada'));

			for (const key of ['grace', undefined, 'grace']) {
				const last = input();
				last.value = 'Draft';
				render(view({}, key));
				expect(input()).not.toBe(last);
				expect(input().value).toBe('');
				expect(last.isConnected).toBe(false);
				expect(container.querySelectorAll('input')).toHaveLength(1);
			}
		});

		test('does so at the root too', () => {
			const { input, root } = mount();
			root.render(view({}, 'ada'));
			const first = input();
			root.render(view({}, 'ada'));
			expect(input()).toBe(first);
			root.render(view({}, 'grace'));
			expect(input()).not.toBe(first);
		});

		test('keeps the element the server rendered until the key changes', () => {
			const { container, input, root } = mount();
			const form = (key: string, title = key) => jsx('form', { children: view({ title }, key) });
			container.innerHTML = renderToString(form('ada'), { mode: 'hydrate' });
			const first = input();
			root.hydrate(form('ada'));
			root.render(form('ada', 'other'));
			expect(input()).toBe(first);
			expect(first.title).toBe('other');
			root.render(form('grace'));
			expect(input()).not.toBe(first);
		});
	});

	test('gives new content when a fragment gets another key', () => {
		const { input, render } = mount();
		const group = (key: string) => jsx(Fragment, { children: [jsx('label', {}), jsx('input', {})] }, key);
		render(group('ada'));
		const first = input();
		render(group('ada'));
		expect(input()).toBe(first);
		render(group('grace'));
		expect(input()).not.toBe(first);
	});

	test.each([
		['in a list', (row: JsxRenderable) => [row]],
		['in a list with an item without a key', (row: JsxRenderable) => [jsx('hr', {}), row]],
		['alone', (row: JsxRenderable) => row],
	])('counts the key of the content a keyed component returns: %s', (_, place) => {
		const { input, render } = mount();
		const row = (key: string, title = '') => jsx(Slot, { children: jsx(Wrapped, { title }, key) }, 'row');
		render(place(row('ada')));
		const first = input();
		render(place(row('ada', 'other')));
		expect(input()).toBe(first);
		render(place(row('grace')));
		expect(input()).not.toBe(first);
	});

	test('keeps a row with keyed content that the server rendered, wherever the list is', () => {
		const rows = (...names: string[]) =>
			names.map((name) => jsx(Slot, { children: jsx(Wrapped, { title: name }, `${name}-field`) }, name));
		const lists = [
			(...names: string[]) => jsx('form', { children: rows(...names) }),
			(...names: string[]) => jsx(Fragment, { children: rows(...names) }),
		];

		for (const list of lists) {
			const { container, input, root } = mount();
			container.innerHTML = renderToString(list('ada', 'grace'), { mode: 'hydrate' });
			const [ada, grace] = container.querySelectorAll('input');
			root.hydrate(list('ada', 'grace'));
			root.render(list('grace', 'ada'));
			expect([...container.querySelectorAll('input')]).toEqual([grace, ada]);
			expect(input()).toBe(grace);
		}
	});

	test('keeps a row with keyed content while an item without a key comes and goes', () => {
		const { input, render } = mount();
		const row = jsx(Slot, { children: jsx(Wrapped, {}, 'field') }, 'row');
		render([row]);
		const first = input();
		render([jsx('hr', {}), row]);
		expect(input()).toBe(first);
		render([row]);
		expect(input()).toBe(first);
	});

	test('counts the key of what a signal holds, and ends its subscription with its own key', () => {
		const { input, render } = mount();
		const person = signal(jsx(Field, {}, 'ada'));
		const view = (key: string) => jsx(Slot, { children: person }, key);
		render(view('chat'));
		const first = input();
		person.set(jsx(Field, { title: 'other' }, 'ada'));
		render(view('chat'));
		expect(input()).toBe(first);
		expect(person.listeners.size).toBe(1);

		person.set(jsx(Field, {}, 'grace'));
		const second = input();
		expect(second).not.toBe(first);

		render(view('other chat'));
		expect(input()).not.toBe(second);
		expect(person.listeners.size).toBe(1);

		render(jsx(Field, {}, 'grace'));
		expect(person.listeners.size).toBe(0);
		expect(input()).toBeInstanceOf(HTMLInputElement);
	});

	test('keeps the element when its value moves into a signal under the same key', () => {
		const { input, render } = mount();
		render(jsx(Slot, { children: jsx('input', {}) }, 'chat'));
		const first = input();
		render(jsx(Slot, { children: signal(jsx('input', {})) }, 'chat'));
		expect(input()).toBe(first);
	});

	test('cleans the old content up: refs, listeners, subscriptions and connected elements', () => {
		const disconnected = vi.fn();
		const tagName = 'keyed-single-child-element';
		customElements.define(
			tagName,
			class extends HTMLElement {
				disconnectedCallback() {
					disconnected();
				}
			},
		);
		const { container, render } = mount();
		const title = signal('one');
		const calls: string[] = [];
		const attach = () => {
			calls.push('attach');
			return () => calls.push('detach');
		};
		const chat = (key: string) =>
			jsx(
				'section',
				{
					children: [
						jsx('button', {
							title,
							'on:click': () => calls.push(`click ${key}`),
							ref: attach,
						}),
						jsx(tagName, {}),
					],
				},
				key,
			);
		render(chat('ada'));
		const old = container.querySelector('button')!;
		render(chat('ada'));
		expect(calls).toEqual(['attach']);
		expect(disconnected).not.toHaveBeenCalled();

		render(chat('grace'));
		expect(calls).toEqual(['attach', 'detach', 'attach']);
		expect(disconnected).toHaveBeenCalledOnce();
		expect(title.listeners.size).toBe(1);

		old.click();
		title.set('two');
		expect(calls).toHaveLength(3);
		expect(old.title).toBe('one');
		expect(container.querySelector('button')!.title).toBe('two');
	});

	test('replaces an element that other code moved away, and leaves that one where it is', () => {
		const { container, input, render } = mount();
		render(jsx('input', {}, 'ada'));
		const moved = input();
		document.body.append(moved);
		render(jsx('input', {}, 'ada'));
		expect(container.querySelector('input')).toBeNull();
		render(jsx('input', {}, 'grace'));
		expect(input()).not.toBe(moved);
		expect(moved.parentNode).toBe(document.body);
	});

	test('goes on in a container that moved to another place in the page', () => {
		const { container, input, render } = mount();
		render(jsx('input', {}, 'ada'));
		const first = input();
		const main = document.createElement('main');
		document.body.append(main);
		main.append(container);
		render(jsx('input', { title: 'other' }, 'ada'));
		expect(input()).toBe(first);
		render(jsx('input', {}, 'grace'));
		expect(input()).not.toBe(first);
	});
});
