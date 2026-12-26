import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	FrameLoopController,
	createFrameLoopController,
	type FrameLoopControllerConfig,
} from './frame-loop-controller';
import { frames, scrollerWithTarget } from './viewport.fixture';

const loops: FrameLoopController[] = [];

function attach(config: FrameLoopControllerConfig): FrameLoopController {
	const loop = new FrameLoopController(config);
	loops.push(loop);
	loop.attach();
	return loop;
}

function hidePage(hidden: boolean): void {
	vi.spyOn(document, 'hidden', 'get').mockReturnValue(hidden);
	document.dispatchEvent(new Event('visibilitychange'));
}

describe('FrameLoopController', () => {
	afterEach(() => {
		loops.splice(0).forEach((loop) => loop.destroy());
		document.body.replaceChildren();
		vi.restoreAllMocks();
	});

	it('calls on every frame until false, then asks for no more frames', async () => {
		let left = 3;
		const onFrame = vi.fn(() => (--left > 0 ? undefined : false));
		attach({ onFrame });
		await frames(5);
		expect(onFrame).toHaveBeenCalledTimes(3);

		const requests = vi.spyOn(window, 'requestAnimationFrame');
		await new Promise((resolve) => setTimeout(resolve, 80));
		expect(requests).not.toHaveBeenCalled();
	});

	it('wakes only its own loop, and shares one frame between loops', async () => {
		const first = vi.fn(() => false);
		const second = vi.fn(() => false);
		const loop = attach({ onFrame: first });
		const other = attach({ onFrame: second });
		await frames();
		first.mockClear();
		second.mockClear();

		loop.wake();
		await frames();
		expect(first).toHaveBeenCalledTimes(1);
		expect(second).not.toHaveBeenCalled();

		const requests = vi.spyOn(window, 'requestAnimationFrame');
		loop.wake();
		other.wake();
		expect(requests).toHaveBeenCalledTimes(1);
	});

	it('stays awake while kept, until released or destroyed', async () => {
		const onFrame = vi.fn(() => false);
		const loop = attach({ onFrame });
		const release = loop.keepAwake();
		await frames(5);
		expect(onFrame.mock.calls.length).toBeGreaterThan(3);

		release();
		await frames();
		onFrame.mockClear();
		await frames();
		expect(onFrame).not.toHaveBeenCalled();

		loop.keepAwake();
		loop.destroy();
		loop.attach();
		await frames();
		expect(onFrame).toHaveBeenCalledTimes(1);
	});

	it('runs again when woken from its own frame', async () => {
		let calls = 0;
		const loop: FrameLoopController = attach({
			onFrame: () => {
				if (++calls < 3) loop.wake();
				return false;
			},
		});
		await frames(6);
		expect(calls).toBe(3);
	});

	it('calls a resting loop again at its own restInterval only', async () => {
		const checked = vi.fn(() => false);
		const unchecked = vi.fn(() => false);
		const loop = attach({ onFrame: checked, restInterval: 10 });
		attach({ onFrame: unchecked });

		await vi.waitFor(() => expect(checked.mock.calls.length).toBeGreaterThan(3));
		expect(unchecked).toHaveBeenCalledTimes(1);

		loop.destroy();
		checked.mockClear();
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(checked).not.toHaveBeenCalled();
	});

	it('stops the rest timer of a hidden page and starts it when shown', async () => {
		const onFrame = vi.fn(() => false);
		attach({ onFrame, restInterval: 10 });
		await frames();
		hidePage(true);
		await new Promise((resolve) => setTimeout(resolve, 30));
		onFrame.mockClear();
		const timers = vi.spyOn(window, 'setTimeout');
		await frames();
		expect(onFrame).not.toHaveBeenCalled();
		expect(timers.mock.calls.filter(([, delay]) => delay === 10)).toHaveLength(0);

		hidePage(false);
		await vi.waitFor(() => expect(onFrame).toHaveBeenCalled());
	});

	it('does not run while its targets are out of view, kept awake or not', async () => {
		const { scroller, target } = scrollerWithTarget(1000);
		const onFrame = vi.fn(() => true);
		const loop = attach({ getTargets: () => [target], onFrame });
		loop.keepAwake();
		await frames();
		expect(onFrame).not.toHaveBeenCalled();

		scroller.scrollTop = 1000;
		await vi.waitFor(() => expect(onFrame).toHaveBeenCalled());

		scroller.scrollTop = 0;
		await frames();
		onFrame.mockClear();
		await frames();
		expect(onFrame).not.toHaveBeenCalled();
	});

	it('waits for attach() while every target is null', async () => {
		let target: Element | null = null;
		const onFrame = vi.fn(() => false);
		const loop = attach({ getTargets: () => [target], onFrame });
		await frames();
		expect(onFrame).not.toHaveBeenCalled();

		target = document.body;
		loop.attach();
		await vi.waitFor(() => expect(onFrame).toHaveBeenCalled());
	});

	it('reports a callback that throws, drops it and goes on with the others', async () => {
		const reported = vi.spyOn(window, 'reportError').mockImplementation(() => {});
		const failing = vi.fn(() => {
			throw new Error('broken');
		});
		const other = vi.fn(() => true);
		const loop = attach({ onFrame: failing });
		attach({ onFrame: other });
		await frames(5);

		expect(failing).toHaveBeenCalledTimes(1);
		expect(reported).toHaveBeenCalledTimes(1);
		expect(other.mock.calls.length).toBeGreaterThan(3);

		loop.wake();
		loop.attach();
		await frames();
		expect(failing).toHaveBeenCalledTimes(1);
		loop.destroy();
		loop.attach();
		await frames();
		expect(failing).toHaveBeenCalledTimes(2);
	});

	it('comes back after a callback that destroyed its own loop and then threw', async () => {
		vi.spyOn(window, 'reportError').mockImplementation(() => {});
		const onFrame = vi.fn(() => {
			if (onFrame.mock.calls.length === 1) {
				loop.destroy();
				throw new Error('broken');
			}
			return false;
		});
		const loop: FrameLoopController = attach({ onFrame });
		await frames();

		loop.attach();
		await frames();

		expect(onFrame).toHaveBeenCalledTimes(2);
	});

	it('is safe when a callback adds and removes loops during a frame', async () => {
		const late = vi.fn(() => false);
		const removed = vi.fn(() => false);
		let other: FrameLoopController;
		attach({
			onFrame: () => {
				other.destroy();
				attach({ onFrame: late });
				return false;
			},
		});
		other = attach({ onFrame: removed });
		await frames(5);

		expect(removed).not.toHaveBeenCalled();
		expect(late).toHaveBeenCalledTimes(1);
	});

	it('cancels the frame and the timer once the last loop leaves', async () => {
		const cancel = vi.spyOn(window, 'cancelAnimationFrame');
		const onFrame = vi.fn(() => true);
		const loop = attach({ onFrame, restInterval: 10 });
		loop.destroy();
		await frames();

		expect(cancel).toHaveBeenCalled();
		expect(onFrame).not.toHaveBeenCalled();
	});

	it('is bound to a host by its factory', async () => {
		const connected: Array<() => void> = [];
		const cleanup: Array<() => void> = [];
		const onFrame = vi.fn(() => true);
		createFrameLoopController(
			{
				registerConnectedCallback: (callback) => connected.push(callback),
				registerCleanupCallback: (callback) => cleanup.push(callback),
			},
			{ onFrame },
		);

		connected.forEach((callback) => callback());
		await vi.waitFor(() => expect(onFrame).toHaveBeenCalled());
		cleanup.forEach((callback) => callback());
		onFrame.mockClear();
		await frames();
		expect(onFrame).not.toHaveBeenCalled();
	});
});
