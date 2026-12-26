import { isServer } from '@ecopages/radiant/is-server';
import { bindController, type Controller, type ControllerHost } from './controller';
import { addFrameTask, removeFrameTask, wakeFrameTask, type FrameTask } from './frame-loop';
import { IntersectionController } from './intersection-controller';

/** The callback of a `FrameLoopController` and when it runs. */
export type FrameLoopControllerConfig = {
	/**
	 * Draws what has changed. Return `false` when there is nothing left to change, so the loop can rest; anything
	 * else asks for the next frame. `time` is from `performance.now()`.
	 */
	onFrame: (time: number) => boolean | void;
	/** Elements the callback draws in. It does not run while none of them is in view. Resolved on every `attach()`. */
	getTargets?: () => ReadonlyArray<Element | null>;
	/** While this loop rests, call `onFrame` again every this many ms. Without it, a resting loop waits for `wake()`. */
	restInterval?: number;
};

/**
 * Runs a callback on the one `requestAnimationFrame` loop that all controllers of the page share.
 *
 * @remarks
 * A loop rests once `onFrame` returned `false` and nothing keeps it awake; no frames are asked for while every loop
 * rests. `attach()` wakes it, and so does a target coming back into view. It hears of nothing else: call `wake()`
 * when something may have changed, or `keepAwake()` for as long as it keeps changing, as during playback. Both act
 * on this loop only. A resting loop with a `restInterval` calls `onFrame` outside a frame that often.
 *
 * In a background tab the browser gives no frames and the rest timers stop, so `time` jumps once the page is shown
 * again: limit the step of an animation that moves by the time that passed. The loop does not know of reduced
 * motion; whether something moves at all is for `onFrame` to decide.
 *
 * With `getTargets`, the callback waits for the browser to report a target in view, and never runs while all of
 * them are `null`: call `attach()` once they exist. Without it, the callback always runs. A callback that throws is
 * reported with `reportError` and leaves the loop, the others go on; `destroy()` and `attach()` bring it back.
 *
 * @example
 * ```ts
 * private readonly meter = createFrameLoopController(this, {
 *   getTargets: () => [this],
 *   onFrame: () => this.paintLevel(),
 * });
 *
 * setLevel(level: number) {
 *   this.level = level;
 *   this.meter.wake(); // or the meter stays as it was
 * }
 * ```
 */
export class FrameLoopController implements Controller {
	private attached = false;
	private failed = false;
	private readonly keeps = new Set<symbol>();
	private readonly view: IntersectionController | null;
	private readonly task: FrameTask;

	constructor(config: FrameLoopControllerConfig) {
		const { getTargets } = config;
		this.view = getTargets ? new IntersectionController({ getTargets, onChange: () => this.sync() }) : null;
		this.task = {
			run: (time) => config.onFrame(time),
			isKeptAwake: () => this.keeps.size > 0,
			restInterval: config.restInterval,
			onError: () => (this.failed = true),
			isAwake: false,
		};
	}

	attach(): void {
		if (isServer) {
			return;
		}
		this.attached = true;
		this.view?.attach();
		this.sync();
	}

	/** @remarks Ends what `keepAwake()` started. */
	destroy(): void {
		this.attached = false;
		this.failed = false;
		this.keeps.clear();
		this.view?.destroy();
		removeFrameTask(this.task);
	}

	/** Calls `onFrame` on the next frame again. */
	wake(): void {
		wakeFrameTask(this.task);
	}

	/**
	 * Calls `onFrame` on every frame until the returned function is called, whatever it returns.
	 *
	 * @remarks It does not override the targets: nothing runs while they are out of view. Calling the returned
	 * function again does nothing. `destroy()` ends it, and so does a reconnect of the host, which destroys and
	 * attaches: call it again after one.
	 */
	keepAwake(): () => void {
		const keep = Symbol();
		this.keeps.add(keep);
		this.wake();
		return () => {
			this.keeps.delete(keep);
		};
	}

	private sync(): void {
		if (this.attached && !this.failed && (this.view?.intersecting ?? true)) {
			addFrameTask(this.task);
		} else {
			removeFrameTask(this.task);
		}
	}
}

/**
 * Creates a `FrameLoopController` that attaches when `host` connects and is destroyed when it disconnects.
 *
 * @example
 * ```ts
 * // in a RadiantElement subclass
 * createFrameLoopController(this, { getTargets: () => [this], onFrame: () => this.draw() });
 * ```
 */
export function createFrameLoopController(
	host: ControllerHost,
	config: FrameLoopControllerConfig,
): FrameLoopController {
	return bindController(host, new FrameLoopController(config));
}
