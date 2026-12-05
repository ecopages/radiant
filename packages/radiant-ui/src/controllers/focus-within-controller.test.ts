import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ControllerHost } from './controller';
import { FocusWithinController, createFocusWithinController } from './focus-within-controller';
import { PortalController } from './portal-controller';

describe('FocusWithinController', () => {
	const controllers: { destroy(): void }[] = [];

	const cleanupSilence: Array<() => void> = [];

	afterEach(() => {
		cleanupSilence.splice(0).forEach((undo) => undo());
		controllers.splice(0).forEach((controller) => controller.destroy());
		document.body.replaceChildren();
	});

	function mount() {
		const before = document.createElement('button');
		const root = document.createElement('div');
		const first = document.createElement('button');
		const second = document.createElement('button');
		const popup = document.createElement('div');
		const option = document.createElement('button');
		const after = document.createElement('button');
		popup.append(option);
		root.append(first, second, popup);
		document.body.append(before, root, after);
		const log: string[] = [];
		const controller = new FocusWithinController({
			getRoot: () => root,
			onEnter: () => log.push('enter'),
			onLeave: () => log.push('leave'),
		});
		controllers.push(controller);
		return { before, root, first, second, popup, option, after, log, controller };
	}

	it('enters once when focus comes in from outside and leaves once when it goes outside', () => {
		const { before, first, after, log, controller } = mount();
		controller.attach();

		before.focus();
		first.focus();
		expect(log).toEqual(['enter']);
		expect(controller.isFocused).toBe(true);

		after.focus();
		expect(log).toEqual(['enter', 'leave']);
		expect(controller.isFocused).toBe(false);
	});

	it('reports nothing while focus moves between the descendants of the root', () => {
		const { first, second, after, log, controller } = mount();
		controller.attach();

		first.focus();
		second.focus();
		first.focus();
		expect(log).toEqual(['enter']);

		after.focus();
		expect(log).toEqual(['enter', 'leave']);
	});

	it('counts a popup a PortalController moved out of the root as inside, and back', () => {
		const { first, popup, option, after, log, controller } = mount();
		const portal = new PortalController({ getNode: () => popup });
		portal.attach();
		controller.attach();
		expect(popup.parentNode).toBe(document.body);

		first.focus();
		option.focus();
		first.focus();
		expect(log).toEqual(['enter']);

		option.focus();
		after.focus();
		expect(log).toEqual(['enter', 'leave']);

		portal.destroy();
	});

	it('does not count a portaled node whose origin is outside the root', () => {
		const { first, after, log, controller } = mount();
		const stranger = document.createElement('div');
		const strangerButton = document.createElement('button');
		stranger.append(strangerButton);
		after.after(stranger);
		const portal = new PortalController({ getNode: () => stranger });
		portal.attach();
		controller.attach();

		first.focus();
		strangerButton.focus();
		expect(log).toEqual(['enter', 'leave']);

		portal.destroy();
	});

	it('leaves when focus moves to nothing, but not when the window loses focus', () => {
		const { first, log, controller } = mount();
		controller.attach();
		first.focus();

		first.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
		expect(document.activeElement).toBe(first);
		expect(log).toEqual(['enter']);

		first.blur();
		expect(log).toEqual(['enter', 'leave']);
	});

	it('settles a window blur by the next focus outside, and reports no second enter for the same element', () => {
		const { first, second, after, log, controller } = mount();
		controller.attach();
		first.focus();
		first.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));

		second.focus();
		expect(log).toEqual(['enter']);

		second.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
		after.focus();
		expect(log).toEqual(['enter', 'leave']);
	});

	it('hands the event that caused each report to the callbacks', () => {
		const { first, after, root } = mount();
		const events: string[] = [];
		const controller = new FocusWithinController({
			getRoot: () => root,
			onEnter: (event) => events.push(`${event.type} ${event.target === first}`),
			onLeave: (event) => events.push(`${event.type} ${event.relatedTarget === after}`),
		});
		controllers.push(controller);
		controller.attach();

		first.focus();
		after.focus();
		expect(events).toEqual(['focusin true', 'focusout true']);
	});

	it('takes focus the root holds at attach as inside without an enter', () => {
		const { first, after, log, controller } = mount();
		first.focus();

		controller.attach();
		expect(controller.isFocused).toBe(true);
		first.focus();
		expect(log).toEqual([]);

		after.focus();
		expect(log).toEqual(['leave']);
	});

	it('reads the root on every event and reports nothing for a null root', () => {
		const { first, root, log } = mount();
		let current: HTMLElement | null = null;
		const controller = new FocusWithinController({
			getRoot: () => current,
			onEnter: () => log.push('enter'),
			onLeave: () => log.push('leave'),
		});
		controllers.push(controller);
		controller.attach();

		first.focus();
		expect(log).toEqual([]);

		current = root;
		first.blur();
		first.focus();
		expect(log).toEqual(['enter']);
	});

	it('reports nothing after destroy, and attaches again', () => {
		const { before, first, log, controller } = mount();
		controller.attach();
		controller.destroy();

		first.focus();
		expect(log).toEqual([]);

		before.focus();
		controller.attach();
		first.focus();
		expect(log).toEqual(['enter']);
	});

	it('orders the leave of one controller before the enter of the next when focus moves between them', () => {
		const one = document.createElement('div');
		const two = document.createElement('div');
		const inputOne = document.createElement('input');
		const inputTwo = document.createElement('input');
		one.append(inputOne);
		two.append(inputTwo);
		document.body.append(one, two);
		const log: string[] = [];
		for (const [name, root] of [
			['one', one],
			['two', two],
		] as const) {
			const controller = new FocusWithinController({
				getRoot: () => root,
				onEnter: () => log.push(`enter ${name}`),
				onLeave: () => log.push(`leave ${name}`),
			});
			controllers.push(controller);
			controller.attach();
		}

		inputOne.focus();
		inputTwo.focus();
		expect(log).toEqual(['enter one', 'leave one', 'enter two']);
	});

	function mountPair() {
		const roots = ['a', 'b'].map((name) => {
			const root = document.createElement('div');
			const button = document.createElement('button');
			root.append(button);
			document.body.append(root);
			return { name, root, button };
		});
		const log: string[] = [];
		const attach = (order: readonly string[]) => {
			for (const name of order) {
				const { root } = roots.find((candidate) => candidate.name === name)!;
				const controller = new FocusWithinController({
					getRoot: () => root,
					onEnter: () => log.push(`enter ${name}`),
					onLeave: () => log.push(`leave ${name}`),
				});
				controllers.push(controller);
				controller.attach();
			}
		};
		return { a: roots[0]!, b: roots[1]!, log, attach };
	}

	it('drops a focusin that a handler outran by moving focus on, so the redirect target is the only enter', () => {
		const { a, b, log } = mountPair();
		const c = document.createElement('button');
		const wrapper = document.createElement('div');
		wrapper.append(c);
		document.body.append(wrapper);
		const redirect = (event: Event) => {
			if (event.target === b.button) c.focus();
		};
		window.addEventListener('focusin', redirect, true);
		const roots = [a, b, { name: 'c', root: wrapper, button: c }];
		for (const { name, root } of roots) {
			const controller = new FocusWithinController({
				getRoot: () => root,
				onEnter: () => log.push(`enter ${name}`),
				onLeave: () => log.push(`leave ${name}`),
			});
			controllers.push(controller);
			controller.attach();
		}

		a.button.focus();
		b.button.focus();
		window.removeEventListener('focusin', redirect, true);

		expect(document.activeElement).toBe(c);
		expect(log).toEqual(['enter a', 'leave a', 'enter c']);
	});

	/** Stops every `focusout` before it reaches the document, as a browser that reports none does. */
	function silenceFocusOut(): void {
		const stop = (event: Event) => event.stopPropagation();
		window.addEventListener('focusout', stop, true);
		cleanupSilence.push(() => window.removeEventListener('focusout', stop, true));
	}

	it.each([
		['b then a', ['b', 'a']],
		['a then b', ['a', 'b']],
	])(
		'runs the leave before the enter whatever the attach order (%s), when a focusin settles the leave',
		(_name, order) => {
			const { a, b, log, attach } = mountPair();
			attach(order);
			a.button.focus();
			silenceFocusOut();

			b.button.focus();

			expect(log).toEqual(['enter a', 'leave a', 'enter b']);
		},
	);

	it.each([
		['b then a', ['b', 'a']],
		['a then b', ['a', 'b']],
	])(
		'runs the leave before the enter whatever the attach order (%s), after the focused node was removed',
		(_name, order) => {
			const { a, b, log, attach } = mountPair();
			attach(order);
			a.button.focus();
			silenceFocusOut();
			a.button.remove();

			b.button.focus();

			expect(log).toEqual(['enter a', 'leave a', 'enter b']);
		},
	);

	it('drops the enter of a root when settling a leave moved focus on, so only the root that holds focus now enters', () => {
		const { a, b, log } = mountPair();
		const c = document.createElement('button');
		const wrapper = document.createElement('div');
		wrapper.append(c);
		document.body.append(wrapper);
		const roots = [a, b, { name: 'c', root: wrapper, button: c }];
		for (const { name, root } of roots) {
			const controller = new FocusWithinController({
				getRoot: () => root,
				onEnter: () => log.push(`enter ${name}`),
				onLeave: () => {
					log.push(`leave ${name}`);
					if (name === 'a') c.focus();
				},
			});
			controllers.push(controller);
			controller.attach();
		}
		a.button.focus();
		silenceFocusOut();

		b.button.focus();

		expect(document.activeElement).toBe(c);
		expect(log).toEqual(['enter a', 'leave a', 'enter c']);
	});

	it('hears focus and blur through a wrapper that stops focusin and focusout above the root', async () => {
		const wrapper = document.createElement('div');
		const root = document.createElement('div');
		const input = document.createElement('input');
		root.append(input);
		wrapper.append(root);
		document.body.append(wrapper);
		for (const type of ['focusin', 'focusout']) {
			wrapper.addEventListener(type, (event) => event.stopPropagation());
		}
		const log: string[] = [];
		const controller = new FocusWithinController({
			getRoot: () => root,
			onEnter: () => log.push('enter'),
			onLeave: () => log.push('leave'),
		});
		controllers.push(controller);
		controller.attach();

		input.focus();
		await new Promise((resolve) => setTimeout(resolve, 0));
		input.blur();
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(log).toEqual(['enter', 'leave']);
	});

	it('reports the leave before the new enter for a blur then a focus in one task, when a wrapper stops the events', async () => {
		const wrapper = document.createElement('div');
		const root = document.createElement('div');
		const input = document.createElement('input');
		root.append(input);
		wrapper.append(root);
		document.body.append(wrapper);
		for (const type of ['focusin', 'focusout']) {
			wrapper.addEventListener(type, (event) => event.stopPropagation());
		}
		const log: string[] = [];
		const controller = new FocusWithinController({
			getRoot: () => root,
			onEnter: () => log.push('enter'),
			onLeave: () => log.push('leave'),
		});
		controllers.push(controller);
		controller.attach();
		input.focus();
		await new Promise((resolve) => setTimeout(resolve, 0));

		input.blur();
		input.focus();
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(log).toEqual(['enter', 'leave', 'enter']);
	});

	it('judges a focusin at the document bubble phase, after an ancestor handler that redirects focus', () => {
		const { a, b, log } = mountPair();
		const c = document.createElement('button');
		const wrapper = document.createElement('div');
		wrapper.append(c);
		document.body.append(wrapper);
		b.root.addEventListener('focusin', () => c.focus());
		const roots = [a, b, { name: 'c', root: wrapper, button: c }];
		for (const { name, root } of roots) {
			const controller = new FocusWithinController({
				getRoot: () => root,
				onEnter: () => log.push(`enter ${name}`),
				onLeave: () => log.push(`leave ${name}`),
			});
			controllers.push(controller);
			controller.attach();
		}
		a.button.focus();
		silenceFocusOut();

		b.button.focus();

		expect(document.activeElement).toBe(c);
		expect(log).toEqual(['enter a', 'leave a', 'enter c']);
	});

	it('hears a press and a key through a wrapper that stops pointerdown and keydown above the root', () => {
		const wrapper = document.createElement('div');
		const root = document.createElement('div');
		const input = document.createElement('input');
		const chrome = document.createElement('span');
		root.append(input, chrome);
		wrapper.append(root);
		document.body.append(wrapper);
		for (const type of ['pointerdown', 'keydown']) {
			wrapper.addEventListener(type, (event) => event.stopPropagation());
		}
		const log: string[] = [];
		const controller = new FocusWithinController({
			getRoot: () => root,
			onEnter: () => log.push('enter'),
			onLeave: () => log.push('leave'),
		});
		controllers.push(controller);
		controller.attach();
		input.focus();

		chrome.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 1 }));
		input.blur();
		expect(log).toEqual(['enter']);

		chrome.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
		expect(log).toEqual(['enter', 'leave']);
	});

	describe('a press inside the root', () => {
		function mountPress() {
			const mounted = mount();
			const chrome = document.createElement('span');
			mounted.root.append(chrome);
			const pointer = (type: string, target: Element) =>
				target.dispatchEvent(new PointerEvent(type, { bubbles: true, button: 0, pointerId: 1 }));
			return { ...mounted, chrome, pointer };
		}

		it('holds the leave of focus that goes to nothing until the press ends, and continues the visit when focus returns', async () => {
			const { first, chrome, log, controller, pointer } = mountPress();
			controller.attach();
			first.focus();

			pointer('pointerdown', chrome);
			first.blur();
			expect(log).toEqual(['enter']);

			pointer('pointerup', chrome);
			chrome.dispatchEvent(new MouseEvent('click', { bubbles: true }));
			first.focus();
			await new Promise((resolve) => setTimeout(resolve, 0));

			expect(log).toEqual(['enter']);
			expect(controller.isFocused).toBe(true);
		});

		it('runs the held leave at the end of the press when focus is not inside', async () => {
			const { first, chrome, log, controller, pointer } = mountPress();
			controller.attach();
			first.focus();

			pointer('pointerdown', chrome);
			first.blur();
			chrome.dispatchEvent(new MouseEvent('click', { bubbles: true }));
			expect(log).toEqual(['enter']);

			await new Promise((resolve) => setTimeout(resolve, 0));
			expect(log).toEqual(['enter', 'leave']);
			expect(controller.isFocused).toBe(false);
		});

		it('keeps one visit when the click comes well after pointerup', async () => {
			const { first, chrome, log, controller, pointer } = mountPress();
			controller.attach();
			first.focus();

			pointer('pointerdown', chrome);
			first.blur();
			pointer('pointerup', chrome);
			await new Promise((resolve) => setTimeout(resolve, 250));
			expect(log).toEqual(['enter']);

			chrome.dispatchEvent(new MouseEvent('click', { bubbles: true }));
			first.focus();
			await new Promise((resolve) => setTimeout(resolve, 0));

			expect(log).toEqual(['enter']);
			expect(controller.isFocused).toBe(true);
		});

		it('keeps the visit open after a press with no click until the next pointerdown, then leaves once', async () => {
			const { first, chrome, after, log, controller, pointer } = mountPress();
			controller.attach();
			first.focus();

			pointer('pointerdown', chrome);
			first.blur();
			pointer('pointercancel', chrome);
			await new Promise((resolve) => setTimeout(resolve, 250));
			expect(log).toEqual(['enter']);

			pointer('pointerdown', after);
			expect(log).toEqual(['enter', 'leave']);
		});

		it('keeps the visit open after a press with no click until the next keydown, then leaves once', async () => {
			const { first, chrome, log, controller, pointer } = mountPress();
			controller.attach();
			first.focus();

			pointer('pointerdown', chrome);
			first.blur();
			pointer('pointerup', chrome);
			await new Promise((resolve) => setTimeout(resolve, 250));
			expect(log).toEqual(['enter']);

			document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
			expect(log).toEqual(['enter', 'leave']);
		});

		it('leaves once, at the next focus elsewhere, after a press with no click', async () => {
			const { first, chrome, after, log, controller, pointer } = mountPress();
			controller.attach();
			first.focus();

			pointer('pointerdown', chrome);
			first.blur();
			pointer('pointerup', chrome);
			await new Promise((resolve) => setTimeout(resolve, 250));
			after.focus();

			expect(log).toEqual(['enter', 'leave']);
		});

		it('leaves when the window loses focus while a leave is held', () => {
			const { first, chrome, log, controller, pointer } = mountPress();
			controller.attach();
			first.focus();

			pointer('pointerdown', chrome);
			first.blur();
			pointer('pointerup', chrome);
			window.dispatchEvent(new Event('blur'));

			expect(log).toEqual(['enter', 'leave']);
		});

		it('clears a canceled press when focus returns inside, so a later blur leaves at once', () => {
			const { first, chrome, log, controller, pointer } = mountPress();
			controller.attach();
			first.focus();

			pointer('pointerdown', chrome);
			first.blur();
			pointer('pointercancel', chrome);
			first.focus();
			first.blur();

			expect(log).toEqual(['enter', 'leave']);
		});

		it('keeps one visit when a click handler blurs before the activation refocuses, after pointerup', async () => {
			const { first, chrome, log, controller, pointer } = mountPress();
			controller.attach();
			first.focus();
			chrome.addEventListener('click', () => {
				first.blur();
				first.focus();
			});

			pointer('pointerdown', chrome);
			pointer('pointerup', chrome);
			chrome.dispatchEvent(new MouseEvent('click', { bubbles: true }));
			await new Promise((resolve) => setTimeout(resolve, 0));

			expect(log).toEqual(['enter']);
			expect(controller.isFocused).toBe(true);
		});

		it('keeps the press when focus moves between descendants of the root, so one visit survives the click', async () => {
			const { first, second, chrome, log, controller, pointer } = mountPress();
			controller.attach();
			first.focus();
			second.addEventListener('click', () => {
				second.blur();
				first.focus();
			});

			pointer('pointerdown', chrome);
			second.focus();
			pointer('pointerup', chrome);
			second.dispatchEvent(new MouseEvent('click', { bubbles: true }));
			await new Promise((resolve) => setTimeout(resolve, 0));

			expect(log).toEqual(['enter']);
			expect(controller.isFocused).toBe(true);
		});

		it('still leaves at once when focus moves to an element outside while the press is held', () => {
			const { first, chrome, after, log, controller, pointer } = mountPress();
			controller.attach();
			first.focus();

			pointer('pointerdown', chrome);
			after.focus();

			expect(log).toEqual(['enter', 'leave']);
		});

		it('leaves at once for a press that starts outside every root', () => {
			const { first, after, log, controller, pointer } = mountPress();
			controller.attach();
			first.focus();

			pointer('pointerdown', after);
			first.blur();

			expect(log).toEqual(['enter', 'leave']);
		});

		it('keeps the leave before the next enter when the press ends with focus in another controller', () => {
			const { first, chrome, log, controller, pointer } = mountPress();
			const other = document.createElement('div');
			const otherButton = document.createElement('button');
			other.append(otherButton);
			document.body.append(other);
			const second = new FocusWithinController({
				getRoot: () => other,
				onEnter: () => log.push('enter other'),
				onLeave: () => log.push('leave other'),
			});
			controllers.push(second);
			second.attach();
			controller.attach();
			first.focus();

			pointer('pointerdown', chrome);
			first.blur();
			otherButton.focus();

			expect(log).toEqual(['enter', 'leave', 'enter other']);
		});
	});

	it('attaches and destroys with its host through createFocusWithinController', () => {
		const { first, root, log } = mount();
		let connect = () => {};
		let cleanup = () => {};
		const host: ControllerHost = {
			registerConnectedCallback: (callback) => (connect = callback),
			registerCleanupCallback: (callback) => (cleanup = callback),
		};
		const onEnter = vi.fn(() => log.push('enter'));
		createFocusWithinController(host, { getRoot: () => root, onEnter, onLeave: () => log.push('leave') });

		first.focus();
		first.blur();
		expect(log).toEqual([]);

		connect();
		first.focus();
		expect(log).toEqual(['enter']);

		cleanup();
		first.blur();
		first.focus();
		expect(onEnter).toHaveBeenCalledTimes(1);
		expect(log).toEqual(['enter']);
	});
});
