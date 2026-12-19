import { afterEach, describe, expect, test, vi } from 'vitest';
import { createRoot } from '../src/index.ts';
import { jsx } from '../src/jsx-runtime.ts';
import { type EventBindingHandlers, eventBindingsView } from './fixtures/event-bindings.ts';
import { HYDRATE_EVENT_BINDINGS_HTML } from './fixtures/hydrate-html.ts';

function mountContainer(html = ''): HTMLDivElement {
	const container = document.body.appendChild(document.createElement('div'));
	container.innerHTML = html;
	return container;
}

const element = (container: ParentNode, selector: string) => container.querySelector<HTMLElement>(selector)!;

/** Fires every bound event once, the list rows included. */
function fireAll(container: ParentNode): void {
	element(container, '#save').click();
	element(container, '#query').dispatchEvent(new InputEvent('input', { bubbles: true }));
	element(container, '#query').dispatchEvent(new Event('change', { bubbles: true }));
	element(container, '#blocked').click();
	element(container, '#first').click();
	element(container, '#second').click();
}

function spies() {
	return { save: vi.fn(), type: vi.fn(), commit: vi.fn(), blocked: vi.fn(), row: vi.fn() };
}

function calls(handlers: ReturnType<typeof spies>): number[] {
	return [handlers.save, handlers.type, handlers.commit, handlers.blocked, handlers.row].map(
		(handler) => handler.mock.calls.length,
	);
}

const ONCE_EACH = [1, 1, 1, 1, 2];
const NONE = [0, 0, 0, 0, 0];

afterEach(() => {
	document.body.innerHTML = '';
});

describe('on:* attaches to its element', () => {
	test.each(['click', 'input', 'keydown', 'pointerdown', 'focusin'])(
		'on:%s runs when an ancestor stops the event',
		(type) => {
			const container = mountContainer();
			const handler = vi.fn();
			createRoot(container).render(jsx('div', { children: jsx('button', { [`on:${type}`]: handler }) }));
			const button = element(container, 'button');
			button.parentElement!.addEventListener(type, (event) => event.stopPropagation());

			button.dispatchEvent(new Event(type, { bubbles: true }));

			expect(handler).toHaveBeenCalledTimes(1);
		},
	);

	test('a handler runs on an element moved out of the render root, as a portaled popup is', () => {
		const container = mountContainer();
		const handler = vi.fn();
		createRoot(container).render(jsx('div', { children: jsx('button', { 'on:click': handler }) }));
		const popup = element(container, 'div');

		document.body.append(popup);
		popup.querySelector('button')!.click();

		expect(handler).toHaveBeenCalledTimes(1);
	});

	test('a handler sees the element as `this` and `currentTarget`', () => {
		const container = mountContainer();
		let seen: unknown[] = [];
		function handler(this: unknown, event: Event) {
			seen = [this, event.currentTarget];
		}
		createRoot(container).render(jsx('button', { 'on:click': handler, children: jsx('span', {}) }));

		element(container, 'span').click();

		expect(seen).toEqual([element(container, 'button'), element(container, 'button')]);
	});

	test('stopPropagation in a handler keeps the event from listeners above it', () => {
		const container = mountContainer();
		const above = vi.fn();
		createRoot(container).render(
			jsx('div', { children: jsx('button', { 'on:click': (event: Event) => event.stopPropagation() }) }),
		);
		element(container, 'div').addEventListener('click', above);

		element(container, 'button').click();

		expect(above).not.toHaveBeenCalled();
	});
});

describe('a new on:* handler replaces the one behind the same listener', () => {
	function renderButton(handler: unknown) {
		const container = mountContainer();
		const root = createRoot(container);
		const render = (next: unknown) => root.render(jsx('button', { 'on:click': next }));
		render(handler);
		return { button: element(container, 'button'), render };
	}

	test('it keeps its place among the listeners of the element', () => {
		const seen: string[] = [];
		const { button, render } = renderButton(() => seen.push('jsx'));
		button.addEventListener('click', () => seen.push('other'));

		render(() => seen.push('jsx'));
		render({ handleEvent: () => seen.push('jsx') });
		button.click();

		expect(seen).toEqual(['jsx', 'other']);
	});

	test('an object handler swapped in is `this` of its `handleEvent`', () => {
		const seen: unknown[] = [];
		const next = {
			handleEvent() {
				seen.push(this);
			},
		};
		const { button, render } = renderButton(() => {});

		render(next);
		button.click();

		expect(seen).toHaveLength(1);
		expect(seen[0]).toBe(next);
	});

	test.each([null, undefined, false])('a handler of %s removes the listener', (none) => {
		const seen: string[] = [];
		const handler = () => seen.push('jsx');
		const { button, render } = renderButton(handler);
		button.addEventListener('click', () => seen.push('other'));

		render(none);
		button.click();
		render(handler);
		button.click();

		expect(seen).toEqual(['other', 'other', 'jsx']);
	});

	function renderTwoBindings(second: (generation: number) => unknown) {
		const seen: string[] = [];
		const container = mountContainer();
		const root = createRoot(container);
		let generation = 0;
		const view = (): ReturnType<typeof jsx> => {
			const label = second(generation);
			return jsx('button', {
				'on:click': () => {
					seen.push('first');
					generation += 1;
					root.render(view());
				},
				'on-native:click': label === undefined ? undefined : () => seen.push(`second ${label}`),
			});
		};
		root.render(view());
		element(container, 'button').click();
		return seen;
	}

	test('a handler replaced during dispatch runs in place of the old one', () => {
		expect(renderTwoBindings((generation) => generation)).toEqual(['first', 'second 1']);
	});

	test('a handler removed during dispatch does not run', () => {
		expect(renderTwoBindings((generation) => (generation === 0 ? generation : undefined))).toEqual(['first']);
	});
});

describe('on:* on server-rendered markup', () => {
	function hydrate(handlers: EventBindingHandlers) {
		const container = mountContainer(HYDRATE_EVENT_BINDINGS_HTML);
		const served = element(container, '#save');
		const root = createRoot(container);
		root.hydrate(eventBindingsView(handlers));
		expect(element(container, '#save')).toBe(served);
		return { container, root };
	}

	test('each handler runs once, on the nodes the server rendered', () => {
		const handlers = spies();
		const { container } = hydrate(handlers);

		fireAll(container);

		expect(calls(handlers)).toEqual(ONCE_EACH);
	});

	test('a render after hydration replaces each handler, and removing one removes its listener', () => {
		const served = spies();
		const next = spies();
		const { container, root } = hydrate(served);

		root.render(eventBindingsView(next));
		fireAll(container);
		expect([calls(served), calls(next)]).toEqual([NONE, ONCE_EACH]);

		root.render(eventBindingsView());
		fireAll(container);
		expect(calls(next)).toEqual(ONCE_EACH);
	});

	test('hydrating the same nodes again does not run a handler twice', () => {
		const handlers = spies();
		const { container, root } = hydrate(handlers);

		root.hydrate(eventBindingsView(handlers));
		createRoot(container).hydrate(eventBindingsView(handlers));
		fireAll(container);

		expect(calls(handlers)).toEqual(ONCE_EACH);
	});

	test('unmount removes the listeners', () => {
		const handlers = spies();
		const { container, root } = hydrate(handlers);
		const kept = element(container, 'form');

		root.unmount();
		container.append(kept);
		fireAll(container);

		expect(calls(handlers)).toEqual(NONE);
	});
});
