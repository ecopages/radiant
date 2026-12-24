import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeTimers } from './event.fixture';
import { HoverIntentController, type HoverIntentControllerConfig } from './hover-intent-controller';
import { resetPreviewTimingForTests, resolvePreviewOpenDelay } from './hover-warmup';

describe('HoverIntentController', () => {
	const controllers: HoverIntentController[] = [];

	beforeEach(() => fakeTimers());

	afterEach(() => {
		controllers.splice(0).forEach((controller) => controller.destroy());
		vi.useRealTimers();
		resetPreviewTimingForTests();
		document.body.replaceChildren();
	});

	/** Two triggers in one target, and a surface outside it, as a portal leaves it. */
	function mount(config: Partial<HoverIntentControllerConfig> = {}) {
		const target = document.createElement('div');
		target.innerHTML = '<button data-trigger>A</button><button data-trigger>B</button>';
		const surface = document.createElement('div');
		surface.innerHTML = '<button>Inside</button>';
		const outside = document.createElement('button');
		document.body.append(target, surface, outside);
		const [first, second] = target.querySelectorAll<HTMLElement>('[data-trigger]');
		let open: HTMLElement | null = null;
		const set = (next: HTMLElement | null) => {
			open = next;
			controller.attach();
		};
		const onOpen = vi.fn((trigger: HTMLElement) => set(trigger));
		const onClose = vi.fn(() => set(null));
		const controller = new HoverIntentController({
			getTarget: () => target,
			getTrigger: (element) => element.closest<HTMLElement>('[data-trigger]'),
			getSurface: () => surface,
			getOpenTrigger: () => open,
			getDelay: () => 200,
			getCloseDelay: () => 100,
			onOpen,
			onClose,
			...config,
		});
		controllers.push(controller);
		controller.attach();
		return {
			controller,
			first,
			second,
			surface,
			inside: surface.querySelector('button')!,
			outside,
			onOpen,
			onClose,
		};
	}

	const pointer = (element: Element, type: 'pointerenter' | 'pointerleave', init: PointerEventInit = {}) =>
		element.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse', ...init }));

	it('opens after the delay and closes after the close delay', () => {
		const { first, onOpen, onClose } = mount();
		pointer(first, 'pointerenter');
		vi.advanceTimersByTime(199);
		expect(onOpen).not.toHaveBeenCalled();
		vi.advanceTimersByTime(1);
		expect(onOpen).toHaveBeenCalledExactlyOnceWith(first, 'pointer');

		pointer(first, 'pointerleave');
		vi.advanceTimersByTime(99);
		expect(onClose).not.toHaveBeenCalled();
		vi.advanceTimersByTime(1);
		expect(onClose).toHaveBeenCalledOnce();
	});

	it('forgets an open the pointer did not wait for, and one pending at disconnect', () => {
		const { controller, first, onOpen } = mount();
		pointer(first, 'pointerenter');
		pointer(first, 'pointerleave');
		vi.advanceTimersByTime(1000);
		pointer(first, 'pointerenter');
		controller.destroy();
		vi.advanceTimersByTime(1000);
		expect(onOpen).not.toHaveBeenCalled();
	});

	it('stays open across the gap to a surface outside the target, until the pointer leaves that too', () => {
		const { first, surface, onClose } = mount({ getDelay: () => 0 });
		pointer(first, 'pointerenter');
		pointer(first, 'pointerleave');
		vi.advanceTimersByTime(50);
		pointer(surface, 'pointerenter');
		vi.advanceTimersByTime(1000);
		expect(onClose).not.toHaveBeenCalled();
		pointer(surface, 'pointerleave');
		vi.advanceTimersByTime(100);
		expect(onClose).toHaveBeenCalledOnce();
	});

	it('moves from one trigger to another', () => {
		const { first, second, onOpen, onClose } = mount({ getDelay: () => 0 });
		pointer(first, 'pointerenter');
		pointer(first, 'pointerleave', { relatedTarget: second });
		pointer(second, 'pointerenter');
		vi.advanceTimersByTime(1000);
		expect(onOpen.mock.lastCall?.[0]).toBe(second);
		expect(onClose).not.toHaveBeenCalled();
	});

	it('ignores touch, and everything while disabled', () => {
		let enabled = true;
		const { first, onOpen, onClose } = mount({ getDelay: () => 0, getEnabled: () => enabled });
		pointer(first, 'pointerenter', { pointerType: 'touch' });
		expect(onOpen).not.toHaveBeenCalled();
		pointer(first, 'pointerenter');
		enabled = false;
		pointer(first, 'pointerleave');
		vi.advanceTimersByTime(1000);
		expect(onClose).not.toHaveBeenCalled();
	});

	it('opens on focus, stays while keyboard focus is in the trigger or surface, and closes when it leaves', () => {
		const { first, inside, outside, onOpen, onClose } = mount({ getDelay: () => 0 });
		first.focus();
		expect(onOpen).toHaveBeenCalledExactlyOnceWith(first, 'focus');
		pointer(first, 'pointerleave');
		inside.focus();
		pointer(first, 'pointerleave');
		vi.advanceTimersByTime(1000);
		expect(onClose).not.toHaveBeenCalled();
		outside.focus();
		vi.advanceTimersByTime(100);
		expect(onClose).toHaveBeenCalledOnce();
	});

	it('leaves focus on a trigger alone without openOnFocus', () => {
		const { first, onOpen, onClose } = mount({ getDelay: () => 0, openOnFocus: false });
		first.focus();
		expect(onOpen).not.toHaveBeenCalled();
		pointer(first, 'pointerenter');
		pointer(first, 'pointerleave');
		vi.advanceTimersByTime(100);
		expect(onClose).toHaveBeenCalledOnce();
	});

	it('does not reopen on focus after a dismiss until focus has left', () => {
		const { controller, first, outside, onOpen } = mount({ getDelay: () => 0 });
		controller.dismiss();
		first.focus();
		expect(onOpen).not.toHaveBeenCalled();
		outside.focus();
		first.focus();
		expect(onOpen).toHaveBeenCalledOnce();
	});

	it('opens at once while another surface that shares the warmup is open, and waits again once they disconnect', () => {
		const one = mount({ sharesWarmup: true });
		const two = mount({ sharesWarmup: true });
		const apart = mount();
		pointer(one.first, 'pointerenter');
		vi.advanceTimersByTime(200);
		pointer(two.first, 'pointerenter');
		pointer(apart.first, 'pointerenter');
		expect(two.onOpen).toHaveBeenCalledOnce();
		expect(apart.onOpen).not.toHaveBeenCalled();

		one.controller.destroy();
		two.controller.destroy();
		expect(resolvePreviewOpenDelay(600, Date.now() + 1000)).toBe(600);
	});
});
