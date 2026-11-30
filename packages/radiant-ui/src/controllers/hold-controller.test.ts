import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeTimers } from './event.fixture';
import { HoldController, createHoldController, type HoldControllerConfig } from './hold-controller';

describe('HoldController', () => {
	const controllers: HoldController[] = [];

	afterEach(() => {
		controllers.splice(0).forEach((controller) => controller.destroy());
		vi.useRealTimers();
		document.body.replaceChildren();
	});

	function mount(config: Partial<HoldControllerConfig> = {}) {
		const button = document.createElement('button');
		button.style.cssText = 'position: fixed; left: 0; top: 0; width: 100px; height: 40px;';
		document.body.append(button);
		const onClick = vi.fn();
		button.addEventListener('click', onClick);
		const onHold = vi.fn();
		const onEnd = vi.fn();
		const controller = new HoldController({ getTarget: () => button, onHold, onEnd, ...config });
		controllers.push(controller);
		controller.attach();
		return { button, onClick, onHold, onEnd, controller };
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

	/** A pointer press and release, followed by the click a browser sends for it. */
	const release = (target: HTMLElement, init: { x?: number; y?: number } = {}) => {
		pointer(target, 'pointerup', init);
		target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
	};

	it('fires onHold once the press lasts the delay, then reports a held release that does not click', () => {
		fakeTimers();
		const { button, onClick, onHold, onEnd } = mount({ delay: 300 });

		pointer(button, 'pointerdown');
		vi.advanceTimersByTime(299);
		expect(onHold).not.toHaveBeenCalled();
		vi.advanceTimersByTime(1);
		expect(onHold).toHaveBeenCalledTimes(1);

		release(button);
		expect(onEnd).toHaveBeenCalledWith(expect.objectContaining({ reason: 'release', held: true }));
		expect(onClick).not.toHaveBeenCalled();
	});

	it('lets a quick press click and reports it as not held', () => {
		fakeTimers();
		const { button, onClick, onHold, onEnd } = mount();

		pointer(button, 'pointerdown');
		vi.advanceTimersByTime(100);
		release(button);
		vi.advanceTimersByTime(1000);

		expect(onHold).not.toHaveBeenCalled();
		expect(onEnd).toHaveBeenCalledWith(expect.objectContaining({ reason: 'release', held: false }));
		expect(onClick).toHaveBeenCalledTimes(1);
	});

	it('cancels on movement past the tolerance, without a hold or a click', () => {
		fakeTimers();
		const { button, onClick, onHold, onEnd } = mount({ tolerance: 10 });

		pointer(button, 'pointerdown', { x: 10, y: 10 });
		pointer(button, 'pointermove', { x: 18, y: 16 });
		expect(onEnd).not.toHaveBeenCalled();
		pointer(button, 'pointermove', { x: 21, y: 10 });
		expect(onEnd).toHaveBeenCalledWith(expect.objectContaining({ reason: 'cancel', held: false }));

		vi.advanceTimersByTime(1000);
		release(button);
		expect(onHold).not.toHaveBeenCalled();
		expect(onEnd).toHaveBeenCalledTimes(1);
		expect(onClick).not.toHaveBeenCalled();
	});

	it('cancels on a scroll, without a hold or a click', () => {
		fakeTimers();
		const { button, onClick, onHold, onEnd } = mount();

		pointer(button, 'pointerdown');
		document.body.dispatchEvent(new Event('scroll'));
		vi.advanceTimersByTime(1000);
		release(button);

		expect(onHold).not.toHaveBeenCalled();
		expect(onEnd).toHaveBeenCalledOnce();
		expect(onEnd).toHaveBeenCalledWith(expect.objectContaining({ reason: 'cancel', held: false }));
		expect(onClick).not.toHaveBeenCalled();
	});

	it('cancels a held press on Escape and on window blur', () => {
		fakeTimers();
		const { button, onClick, onEnd } = mount();

		pointer(button, 'pointerdown');
		vi.advanceTimersByTime(500);
		document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		expect(onEnd).toHaveBeenLastCalledWith(expect.objectContaining({ reason: 'cancel', held: true }));
		release(button);
		expect(onClick).not.toHaveBeenCalled();

		pointer(button, 'pointerdown');
		window.dispatchEvent(new FocusEvent('blur'));
		expect(onEnd).toHaveBeenLastCalledWith(expect.objectContaining({ reason: 'cancel', held: false }));
		expect(onEnd).toHaveBeenCalledTimes(2);
	});

	it('drops a press when the window loses focus, so the next press starts though no pointerup came', () => {
		fakeTimers();
		const onStart = vi.fn();
		const { button, onEnd } = mount({ onStart });

		pointer(button, 'pointerdown');
		window.dispatchEvent(new FocusEvent('blur'));
		pointer(button, 'pointerdown');

		expect(onEnd).toHaveBeenCalledOnce();
		expect(onStart).toHaveBeenCalledTimes(2);
		expect(button.hasAttribute('data-holding')).toBe(true);
	});

	it('drops a canceled press on window blur too, so the next press starts', () => {
		fakeTimers();
		const onStart = vi.fn();
		const { button } = mount({ onStart });

		pointer(button, 'pointerdown', { x: 10, y: 10 });
		pointer(button, 'pointermove', { x: 40, y: 10 });
		window.dispatchEvent(new FocusEvent('blur'));
		pointer(button, 'pointerdown');

		expect(onStart).toHaveBeenCalledTimes(2);
	});

	it('stays detached when its onEnd destroys it on window blur', () => {
		fakeTimers();
		const onStart = vi.fn();
		let controller: HoldController | undefined;
		const mounted = mount({ onStart, onEnd: () => controller?.destroy() });
		controller = mounted.controller;

		pointer(mounted.button, 'pointerdown');
		window.dispatchEvent(new FocusEvent('blur'));
		pointer(mounted.button, 'pointerdown');

		expect(onStart).toHaveBeenCalledOnce();
	});

	it('stops only the pointer click of a held press, not a click() its onEnd makes', () => {
		fakeTimers();
		const { button, onClick } = mount({ onEnd: () => button.click() });

		pointer(button, 'pointerdown');
		vi.advanceTimersByTime(500);
		release(button);

		expect(onClick).toHaveBeenCalledOnce();
		expect(onClick.mock.calls[0]?.[0].detail).toBe(0);
	});

	it('ignores other keys and stops listening for interrupts once the press ends', () => {
		fakeTimers();
		const { button, onEnd } = mount();

		pointer(button, 'pointerdown');
		document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
		expect(onEnd).not.toHaveBeenCalled();
		release(button);
		document.body.dispatchEvent(new Event('scroll'));
		expect(onEnd).toHaveBeenCalledOnce();
	});

	it('sets data-holding and --hold-delay while pressed and data-held once held, and clears them at the end', () => {
		fakeTimers();
		const { button } = mount({ delay: 400 });

		pointer(button, 'pointerdown');
		expect(button.hasAttribute('data-holding')).toBe(true);
		expect(button.style.getPropertyValue('--hold-delay')).toBe('400ms');
		expect(button.hasAttribute('data-held')).toBe(false);

		vi.advanceTimersByTime(400);
		expect(button.hasAttribute('data-held')).toBe(true);

		release(button);
		expect(button.hasAttribute('data-holding')).toBe(false);
		expect(button.hasAttribute('data-held')).toBe(false);
		expect(button.style.getPropertyValue('--hold-delay')).toBe('');
	});

	it('reports whether the pointer is inside the handle, and keeps a held press when it leaves', () => {
		fakeTimers();
		const { button, controller, onEnd } = mount();
		expect(controller.holding).toBe(false);
		expect(controller.inside).toBe(false);

		pointer(button, 'pointerdown');
		vi.advanceTimersByTime(500);
		expect(controller.holding).toBe(true);
		expect(controller.inside).toBe(true);

		pointer(document.body, 'pointermove', { x: 300, y: 300 });
		expect(controller.inside).toBe(false);
		expect(onEnd).not.toHaveBeenCalled();

		pointer(document.body, 'pointermove', { x: 50, y: 20 });
		expect(controller.inside).toBe(true);
	});

	it('holds on the handle getHandle resolves from the pressed element', () => {
		fakeTimers();
		const host = document.createElement('div');
		const first = document.createElement('button');
		const second = document.createElement('button');
		first.dataset.step = '';
		second.dataset.step = '';
		host.append(first, second);
		document.body.append(host);
		const controller = new HoldController({
			getTarget: () => host,
			getHandle: (target) => target?.closest<HTMLElement>('[data-step]') ?? null,
		});
		controllers.push(controller);
		controller.attach();

		pointer(second, 'pointerdown');

		expect(second.hasAttribute('data-holding')).toBe(true);
		expect(first.hasAttribute('data-holding')).toBe(false);
	});

	it('starts only on the handle and when canStart allows', () => {
		fakeTimers();
		const host = document.createElement('div');
		const handle = document.createElement('button');
		const other = document.createElement('span');
		host.append(handle, other);
		document.body.append(host);
		let allow = false;
		const onStart = vi.fn();
		const controller = new HoldController({
			getTarget: () => host,
			getHandle: () => handle,
			canStart: () => allow,
			onStart,
		});
		controllers.push(controller);
		controller.attach();

		pointer(handle, 'pointerdown');
		pointer(handle, 'pointerup');
		allow = true;
		pointer(other, 'pointerdown');
		pointer(other, 'pointerup');
		expect(onStart).not.toHaveBeenCalled();

		pointer(handle, 'pointerdown');
		expect(onStart).toHaveBeenCalledOnce();
		expect(handle.hasAttribute('data-holding')).toBe(true);
	});

	it('cancels a press in flight on destroy and binds to a host', () => {
		fakeTimers();
		const button = document.createElement('button');
		document.body.append(button);
		let connected = () => {};
		let cleanup = () => {};
		const onHold = vi.fn();
		const onEnd = vi.fn();
		createHoldController(
			{
				registerConnectedCallback: (callback) => (connected = callback),
				registerCleanupCallback: (callback) => (cleanup = callback),
			},
			{ getTarget: () => button, onHold, onEnd },
		);

		connected();
		pointer(button, 'pointerdown');
		cleanup();
		vi.advanceTimersByTime(1000);
		expect(onHold).not.toHaveBeenCalled();
		expect(onEnd).toHaveBeenCalledWith(expect.objectContaining({ reason: 'cancel', held: false }));
		expect(button.hasAttribute('data-holding')).toBe(false);

		pointer(button, 'pointerdown');
		vi.advanceTimersByTime(1000);
		expect(onHold).not.toHaveBeenCalled();
	});
});
