import { bindController, type Controller, type ControllerHost } from './controller';
import { EventListenerController } from './event-listener-controller';
import { HoldController } from './hold-controller';

/** The target, timing and step of a `RepeatController`. */
export type RepeatControllerConfig = {
	/** Where presses, keys and clicks are listened for; resolved on every `attach()`. */
	getTarget: () => HTMLElement | null;
	/**
	 * The button that steps, resolved on every press, key and click from the element it reached; see
	 * `HoldControllerConfig.getHandle`. Default: the target.
	 */
	getHandle?: (target: Element | null) => HTMLElement | null;
	/** Milliseconds a press must last before it repeats. Default: `500`. */
	delay?: number;
	/** Milliseconds between repeated steps. Default: `50`. */
	repeat?: number;
	/** Pixels the pointer may move before the repeat starts without canceling the press. Default: `10`. */
	tolerance?: number;
	/** Refuses a press. The primary button and the handle are already required. */
	canStart?: (event: PointerEvent) => boolean;
	/** Takes one step. Return `false` when nothing changed, such as at a bound, to stop repeating for this press. */
	onStep: () => boolean | void;
	/**
	 * Called once when a press, a key press or an assistive-technology click ends, after its steps: when the pointer
	 * lifts or the press is canceled (a touch that lifts over the handle has stepped by then), when Enter or Space is
	 * released or the handle loses focus before that, since its `keyup` then goes elsewhere, and right after the step
	 * of a `click` that comes from no pointer press. A press, by key or pointer, also ends when the next one starts
	 * before its release, which then ends nothing and, for a pointer press, takes no more steps. It runs even when no
	 * step
	 * moved anything, so an owner that reports a change once per press keeps its own record of whether one did.
	 */
	onEnd?: () => void;
};

/**
 * Steps once per press and keeps stepping while the press is held, as the arrows of a native number input do.
 *
 * @remarks
 * Built on `HoldController`, so its cancel rules and click handling apply. A mouse or pen press steps at once; a
 * touch press steps when it lifts over the handle, or once held over it, so a touch that turns into a scroll or
 * slides off the button does not step. A press held
 * past `delay` then steps every `repeat` ms until it ends, is canceled or a step returns `false`. Steps are skipped
 * while the pointer is outside the handle and resume when it comes back. Enter and Space step on every `keydown`,
 * so holding a key repeats at the system's key repeat rate, and their default is prevented so the button does not
 * also click. A key repeat starts no press, so one from a key whose press is over steps nothing. A `click` that comes from no pointer press (`detail` `0`: assistive technology or `click()`) steps
 * once; the click that follows a pointer press does not, since the press already stepped.
 */
export class RepeatController implements Controller {
	private readonly hold: HoldController;
	private readonly keys: Controller;
	private readonly click: Controller;
	private timer: ReturnType<typeof setInterval> | undefined;
	private touch = false;
	private stopped = false;
	/** The `key` of the key press in progress. */
	private pressedKey: string | undefined;
	/** Whether a pointer press has yet to end; a key press ends it before the pointer lifts. */
	private pointerPressed = false;

	constructor(private readonly config: RepeatControllerConfig) {
		this.hold = new HoldController({
			getTarget: config.getTarget,
			getHandle: config.getHandle,
			delay: config.delay,
			tolerance: config.tolerance,
			canStart: config.canStart,
			onStart: (event) => {
				this.endKeyPress();
				this.pointerPressed = true;
				this.touch = event.pointerType === 'touch';
				this.stopped = false;
				if (!this.touch) {
					this.step();
				}
			},
			onHold: () => {
				if (!this.pointerPressed) {
					return;
				}
				if (this.touch && this.hold.inside) {
					this.step();
				}
				if (this.stopped || !this.hold.holding) {
					return;
				}
				this.timer = setInterval(() => {
					if (this.hold.inside) {
						this.step();
					}
				}, config.repeat ?? 50);
			},
			onEnd: ({ reason, held }) => {
				if (this.touch && this.pointerPressed && reason === 'release' && !held && this.hold.inside) {
					this.step();
				}
				this.endPointerPress();
			},
		});
		this.keys = new EventListenerController({
			getTarget: config.getTarget,
			type: ['keydown', 'keyup', 'focusout'],
			listener: (event) => {
				if (event instanceof FocusEvent) {
					if (this.onHandle(event)) {
						this.endKeyPress();
					}
					return;
				}
				if ((event.key !== 'Enter' && event.key !== ' ') || !this.onHandle(event)) {
					return;
				}
				event.preventDefault();
				if (event.type === 'keydown') {
					if (event.key !== this.pressedKey) {
						if (event.repeat) {
							return;
						}
						this.end();
						this.pressedKey = event.key;
					}
					config.onStep();
				} else if (event.key === this.pressedKey) {
					this.endKeyPress();
				}
			},
		});
		this.click = new EventListenerController({
			getTarget: config.getTarget,
			type: 'click',
			listener: (event) => {
				if (event.detail === 0 && this.onHandle(event)) {
					config.onStep();
					config.onEnd?.();
				}
			},
		});
	}

	attach(): void {
		this.hold.attach();
		this.keys.attach();
		this.click.attach();
	}

	destroy(): void {
		this.hold.destroy();
		this.keys.destroy();
		this.click.destroy();
		clearInterval(this.timer);
		this.pressedKey = undefined;
		this.pointerPressed = false;
	}

	/**
	 * Ends the press in progress, by key or pointer, as the next press would: `onEnd` runs and it takes no more steps.
	 * The pointer's release is still followed, so a press that was held does not click.
	 */
	end(): void {
		this.endKeyPress();
		this.endPointerPress();
	}

	private endKeyPress(): void {
		if (this.pressedKey !== undefined) {
			this.pressedKey = undefined;
			this.config.onEnd?.();
		}
	}

	private endPointerPress(): void {
		if (this.pointerPressed) {
			this.pointerPressed = false;
			clearInterval(this.timer);
			this.config.onEnd?.();
		}
	}

	private onHandle(event: Event): boolean {
		const target = event.target instanceof Element ? event.target : null;
		const handle = this.config.getHandle ? this.config.getHandle(target) : this.config.getTarget();
		return !!handle && handle.contains(target);
	}

	private step(): void {
		if (!this.stopped && this.config.onStep() === false) {
			this.stopped = true;
			clearInterval(this.timer);
		}
	}
}

/**
 * Creates a `RepeatController` that attaches when `host` connects and is destroyed when it disconnects.
 *
 * @example
 * ```ts
 * // in a RadiantElement subclass
 * createRepeatController(this, {
 *   getTarget: () => this,
 *   getHandle: () => this.querySelector('[data-increment]'),
 *   onStep: () => this.stepBy(1),
 * });
 * ```
 */
export function createRepeatController(host: ControllerHost, config: RepeatControllerConfig): RepeatController {
	return bindController(host, new RepeatController(config));
}
