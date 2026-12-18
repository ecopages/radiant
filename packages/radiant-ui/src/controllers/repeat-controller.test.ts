import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeTimers } from './event.fixture';
import { RepeatController, createRepeatController, type RepeatControllerConfig } from './repeat-controller';

describe('RepeatController', () => {
	const controllers: RepeatController[] = [];

	afterEach(() => {
		controllers.splice(0).forEach((controller) => controller.destroy());
		vi.useRealTimers();
		document.body.replaceChildren();
	});

	const timers = () => fakeTimers(['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval']);

	function mount(config: Partial<RepeatControllerConfig> = {}) {
		const button = document.createElement('button');
		button.style.cssText = 'position: fixed; left: 0; top: 0; width: 100px; height: 40px;';
		document.body.append(button);
		const onStep = vi.fn<() => boolean | void>();
		const controller = new RepeatController({
			getTarget: () => button,
			onStep,
			delay: 500,
			repeat: 100,
			...config,
		});
		controllers.push(controller);
		controller.attach();
		return { button, onStep, controller };
	}

	const pointer = (target: EventTarget, type: string, init: { x?: number; y?: number; pointerType?: string } = {}) =>
		target.dispatchEvent(
			new PointerEvent(type, {
				bubbles: true,
				pointerId: 1,
				button: 0,
				pointerType: init.pointerType ?? 'mouse',
				clientX: init.x ?? 10,
				clientY: init.y ?? 10,
			}),
		);

	const release = (target: HTMLElement, pointerType = 'mouse') => {
		pointer(target, 'pointerup', { pointerType });
		target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
	};

	it('steps once on a mouse press and not again for its click', () => {
		timers();
		const { button, onStep } = mount();

		pointer(button, 'pointerdown');
		expect(onStep).toHaveBeenCalledTimes(1);
		release(button);
		vi.advanceTimersByTime(2000);

		expect(onStep).toHaveBeenCalledTimes(1);
	});

	it('repeats every interval after the delay and stops on release', () => {
		timers();
		const { button, onStep } = mount();

		pointer(button, 'pointerdown');
		vi.advanceTimersByTime(500);
		expect(onStep).toHaveBeenCalledTimes(1);
		vi.advanceTimersByTime(300);
		expect(onStep).toHaveBeenCalledTimes(4);

		release(button);
		vi.advanceTimersByTime(1000);
		expect(onStep).toHaveBeenCalledTimes(4);
	});

	it('stops repeating when a step returns false', () => {
		timers();
		let left = 3;
		const onStep = vi.fn(() => --left > 0);
		const { button } = mount({ onStep });

		pointer(button, 'pointerdown');
		vi.advanceTimersByTime(2000);
		expect(onStep).toHaveBeenCalledTimes(3);
		release(button);
	});

	it('does not repeat after a press whose first step returns false', () => {
		timers();
		const onStep = vi.fn(() => false);
		const { button } = mount({ onStep });

		pointer(button, 'pointerdown');
		vi.advanceTimersByTime(2000);
		expect(onStep).toHaveBeenCalledTimes(1);
		release(button);
	});

	it('pauses while the pointer is outside the button and resumes when it comes back', () => {
		timers();
		const { button, onStep } = mount();

		pointer(button, 'pointerdown');
		vi.advanceTimersByTime(600);
		expect(onStep).toHaveBeenCalledTimes(2);

		pointer(document.body, 'pointermove', { x: 300, y: 300 });
		vi.advanceTimersByTime(500);
		expect(onStep).toHaveBeenCalledTimes(2);

		pointer(document.body, 'pointermove', { x: 20, y: 20 });
		vi.advanceTimersByTime(200);
		expect(onStep).toHaveBeenCalledTimes(4);
		release(button);
	});

	it('steps on a touch lift, not on the touch press', () => {
		timers();
		const { button, onStep } = mount();

		pointer(button, 'pointerdown', { pointerType: 'touch' });
		expect(onStep).not.toHaveBeenCalled();
		release(button, 'touch');
		expect(onStep).toHaveBeenCalledTimes(1);
	});

	it('steps once a touch is held, then repeats', () => {
		timers();
		const { button, onStep } = mount();

		pointer(button, 'pointerdown', { pointerType: 'touch' });
		vi.advanceTimersByTime(500);
		expect(onStep).toHaveBeenCalledTimes(1);
		vi.advanceTimersByTime(200);
		expect(onStep).toHaveBeenCalledTimes(3);
		release(button, 'touch');
		expect(onStep).toHaveBeenCalledTimes(3);
	});

	it('does not step for a touch that slides off the button, on lift or once held', () => {
		timers();
		const { button, onStep } = mount();

		pointer(button, 'pointerdown', { x: 98, y: 10, pointerType: 'touch' });
		pointer(button, 'pointermove', { x: 104, y: 10, pointerType: 'touch' });
		pointer(button, 'pointerup', { x: 104, y: 10, pointerType: 'touch' });
		expect(onStep).not.toHaveBeenCalled();

		pointer(button, 'pointerdown', { x: 98, y: 10, pointerType: 'touch' });
		pointer(button, 'pointermove', { x: 104, y: 10, pointerType: 'touch' });
		vi.advanceTimersByTime(500);
		expect(onStep).not.toHaveBeenCalled();
		pointer(button, 'pointermove', { x: 90, y: 10, pointerType: 'touch' });
		vi.advanceTimersByTime(100);
		expect(onStep).toHaveBeenCalledTimes(1);
		release(button, 'touch');
	});

	it('does not step a held touch when the button moved away from the finger', () => {
		timers();
		const { button, onStep } = mount();

		pointer(button, 'pointerdown', { pointerType: 'touch' });
		button.style.left = '300px';
		vi.advanceTimersByTime(500);

		expect(onStep).not.toHaveBeenCalled();
		release(button, 'touch');
	});

	it('starts no repeat when the first held step destroys the controller', () => {
		timers();
		let controller: RepeatController | undefined;
		const onStep = vi.fn(() => controller?.destroy());
		const mounted = mount({ onStep });
		controller = mounted.controller;

		pointer(mounted.button, 'pointerdown', { pointerType: 'touch' });
		vi.advanceTimersByTime(500);

		expect(onStep).toHaveBeenCalledOnce();
		expect(vi.getTimerCount()).toBe(0);
	});

	it('does not step for a touch that turns into a scroll', () => {
		timers();
		const { button, onStep } = mount();

		pointer(button, 'pointerdown', { pointerType: 'touch' });
		document.dispatchEvent(new Event('scroll'));
		release(button, 'touch');
		vi.advanceTimersByTime(1000);

		expect(onStep).not.toHaveBeenCalled();
	});

	it('steps on every Enter and Space keydown, key repeats included, and keeps the button from clicking', () => {
		const { button, onStep } = mount();
		const key = (type: string, key: string, repeat = false) =>
			button.dispatchEvent(new KeyboardEvent(type, { key, repeat, bubbles: true, cancelable: true }));

		expect(key('keydown', 'Enter')).toBe(false);
		key('keydown', 'Enter', true);
		key('keyup', 'Enter');
		key('keydown', ' ');
		expect(key('keyup', ' ')).toBe(false);
		key('keydown', 'a');

		expect(onStep).toHaveBeenCalledTimes(3);
	});

	it('steps for a click that no pointer press produced', () => {
		const { button, onStep } = mount();

		button.click();

		expect(onStep).toHaveBeenCalledTimes(1);
	});

	it('listens on the target for the handle only, and binds to a host', () => {
		timers();
		const host = document.createElement('div');
		const handle = document.createElement('button');
		const other = document.createElement('button');
		host.append(handle, other);
		document.body.append(host);
		let connected = () => {};
		let cleanup = () => {};
		const onStep = vi.fn();
		createRepeatController(
			{
				registerConnectedCallback: (callback) => (connected = callback),
				registerCleanupCallback: (callback) => (cleanup = callback),
			},
			{ getTarget: () => host, getHandle: () => handle, onStep },
		);

		connected();
		other.click();
		pointer(other, 'pointerdown');
		pointer(other, 'pointerup');
		expect(onStep).not.toHaveBeenCalled();

		handle.click();
		pointer(handle, 'pointerdown');
		expect(onStep).toHaveBeenCalledTimes(2);

		cleanup();
		vi.advanceTimersByTime(2000);
		handle.click();
		expect(onStep).toHaveBeenCalledTimes(2);
	});

	describe('onEnd', () => {
		it('runs once when a held press is released, after its steps', () => {
			timers();
			const order: string[] = [];
			const { button } = mount({ onStep: () => void order.push('step'), onEnd: () => order.push('end') });

			pointer(button, 'pointerdown');
			vi.advanceTimersByTime(500 + 2 * 100);
			expect(order).toEqual(['step', 'step', 'step']);
			release(button);
			vi.advanceTimersByTime(2000);

			expect(order).toEqual(['step', 'step', 'step', 'end']);
		});

		it('runs once when the press is canceled', () => {
			timers();
			const onEnd = vi.fn();
			const { button } = mount({ onEnd });

			pointer(button, 'pointerdown');
			vi.advanceTimersByTime(700);
			pointer(button, 'pointercancel');
			pointer(button, 'pointerup');

			expect(onEnd).toHaveBeenCalledTimes(1);
		});

		it('runs after the step of a touch that lifts over the button', () => {
			timers();
			const order: string[] = [];
			const { button } = mount({ onStep: () => void order.push('step'), onEnd: () => order.push('end') });

			pointer(button, 'pointerdown', { pointerType: 'touch' });
			expect(order).toEqual([]);
			release(button, 'touch');

			expect(order).toEqual(['step', 'end']);
		});

		it('runs when Enter or Space is released, not on each key repeat', () => {
			const onEnd = vi.fn();
			const { button, onStep } = mount({ onEnd });
			const key = (type: string, key: string) =>
				button.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, cancelable: true }));

			key('keydown', 'Enter');
			key('keydown', 'Enter');
			expect(onStep).toHaveBeenCalledTimes(2);
			expect(onEnd).not.toHaveBeenCalled();
			key('keyup', 'Enter');
			key('keydown', ' ');
			key('keyup', ' ');

			expect(onEnd).toHaveBeenCalledTimes(2);
		});

		it.each([
			['the first', ['Enter', ' ']],
			['the second', [' ', 'Enter']],
		])('ends each of two overlapping key presses on its own when %s is released first', (_name, releases) => {
			const order: string[] = [];
			const { button } = mount({ onStep: () => void order.push('step'), onEnd: () => order.push('end') });
			const key = (type: string, key: string) =>
				button.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, cancelable: true }));

			key('keydown', 'Enter');
			key('keydown', ' ');
			key('keydown', ' ');
			for (const released of releases) {
				key('keyup', released);
			}

			expect(order).toEqual(['step', 'end', 'step', 'step', 'end']);
		});

		it('ignores the key repeat of a key whose press is over', () => {
			const order: string[] = [];
			const { button } = mount({ onStep: () => void order.push('step'), onEnd: () => order.push('end') });
			const key = (type: string, key: string, repeat = false) =>
				button.dispatchEvent(new KeyboardEvent(type, { key, repeat, bubbles: true, cancelable: true }));

			key('keydown', 'Enter');
			key('keydown', ' ');
			expect(key('keydown', 'Enter', true)).toBe(false);
			key('keyup', ' ');
			key('keydown', 'Enter', true);
			key('keyup', 'Enter');

			expect(order).toEqual(['step', 'end', 'step', 'end']);
		});

		it('ends a key press when a pointer press starts during it', () => {
			timers();
			const order: string[] = [];
			const { button } = mount({ onStep: () => void order.push('step'), onEnd: () => order.push('end') });
			const key = (type: string) =>
				button.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', bubbles: true, cancelable: true }));

			key('keydown');
			pointer(button, 'pointerdown');
			release(button);
			key('keyup');

			expect(order).toEqual(['step', 'end', 'step', 'end']);
		});

		it('ends a pointer press when a key press starts during it, and stops its repeat', () => {
			timers();
			const order: string[] = [];
			const { button } = mount({ onStep: () => void order.push('step'), onEnd: () => order.push('end') });
			const key = (type: string) =>
				button.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', bubbles: true, cancelable: true }));

			pointer(button, 'pointerdown');
			key('keydown');
			vi.advanceTimersByTime(2000);
			key('keyup');
			release(button);

			expect(order).toEqual(['step', 'end', 'step', 'end']);
		});

		it('ends a repeating pointer press when a key press starts during it', () => {
			timers();
			const order: string[] = [];
			const { button } = mount({ onStep: () => void order.push('step'), onEnd: () => order.push('end') });
			const key = (type: string) =>
				button.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', bubbles: true, cancelable: true }));

			pointer(button, 'pointerdown');
			vi.advanceTimersByTime(600);
			key('keydown');
			vi.advanceTimersByTime(2000);
			key('keyup');
			release(button);

			expect(order).toEqual(['step', 'step', 'end', 'step', 'end']);
		});

		it('runs once when the button loses focus mid key press, and not for its late key release', () => {
			const onEnd = vi.fn();
			const { button } = mount({ onEnd });
			const key = (type: string) =>
				button.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', bubbles: true, cancelable: true }));

			button.focus();
			key('keydown');
			button.blur();
			expect(onEnd).toHaveBeenCalledTimes(1);
			key('keyup');

			expect(onEnd).toHaveBeenCalledTimes(1);
		});

		it('does not run when the button loses focus during a pointer press', () => {
			timers();
			const onEnd = vi.fn();
			const { button } = mount({ onEnd });

			button.focus();
			pointer(button, 'pointerdown');
			button.blur();
			expect(onEnd).not.toHaveBeenCalled();
			release(button);

			expect(onEnd).toHaveBeenCalledTimes(1);
		});

		it('runs right after a click that comes from no pointer press', () => {
			const order: string[] = [];
			const { button } = mount({ onStep: () => void order.push('step'), onEnd: () => order.push('end') });

			button.click();

			expect(order).toEqual(['step', 'end']);
		});
	});
});
