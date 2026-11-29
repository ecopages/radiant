import { bindController, type Controller, type ControllerHost } from './controller';
import { EventListenerController } from './event-listener-controller';
import { PointerDragController } from './pointer-drag-controller';

/** How a press ended: the pointer was lifted, or something canceled it first. */
export type HoldEndReason = 'release' | 'cancel';

/** What `onEnd` receives once per press. */
export type HoldEnd = {
	reason: HoldEndReason;
	/** Whether `onHold` had run, so the press was a hold. */
	held: boolean;
	/** The event that ended or canceled the press: a pointer event, the Escape `keydown`, a `scroll` or a `blur`. */
	event: Event;
};

/** The target, timing and callbacks of a `HoldController`. */
export type HoldControllerConfig = {
	/** Where presses are listened for; resolved on every `attach()`. */
	getTarget: () => HTMLElement | null;
	/**
	 * The element a press must start in and that the hold is on, resolved on every press from the element pressed.
	 * Default: the target.
	 *
	 * @remarks
	 * Lets `getTarget` be the host, which always exists, while a button the host does not render is the one that
	 * holds, such as `(target) => target?.closest('[data-step]')` for several buttons. `null` means no handle was
	 * pressed and no press starts.
	 */
	getHandle?: (target: Element | null) => HTMLElement | null;
	/** Milliseconds a press must last to be a hold. Default: `500`. */
	delay?: number;
	/** Pixels the pointer may move before the hold fires without canceling the press. Default: `10`. */
	tolerance?: number;
	/** Refuses a press. The primary button and the handle are already required. */
	canStart?: (event: PointerEvent) => boolean;
	/** Called on the accepted press. */
	onStart?: (event: PointerEvent) => void;
	/** Called once the press has lasted `delay`, with the last pointer event of the press. */
	onHold?: (event: PointerEvent) => void;
	/** Called once per press, however it ends. */
	onEnd?: (end: HoldEnd) => void;
};

type HoldPhase = 'pending' | 'held' | 'canceled';

type HoldSession = {
	handle: HTMLElement;
	phase: HoldPhase;
	timer: ReturnType<typeof setTimeout> | undefined;
	last: PointerEvent;
};

function isOver(element: Element, { clientX, clientY }: PointerEvent): boolean {
	const rect = element.getBoundingClientRect();
	return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
}

/**
 * Reports a press and hold: `onHold` once a primary-button press has lasted `delay`, and `onEnd` when it ends.
 *
 * @remarks
 * Built on `PointerDragController` with capture off, so the press, the single followed pointer and its end are
 * that controller's. Before the hold fires, moving more than `tolerance` px cancels the press; at any point a
 * `scroll` anywhere in the document, Escape, the window losing focus or a pointer cancel cancels it. A press that
 * was canceled or that became a hold does not click: the pointer `click` that follows its release is stopped in the
 * capture phase on the target, while a `click` with `detail` `0` (keyboard, assistive technology, `click()`) passes.
 * A quick press that ends before `delay` clicks as usual. The window losing focus also drops the press, since its
 * release may happen in another window and never reach the document.
 *
 * While pressed the handle has `data-holding` and `--hold-delay` (the delay in ms, for a progress transition), and
 * once held `data-held`; all three are removed when the press ends or is canceled. `inside` says whether the pointer
 * is over the handle, for an owner that pauses while it is not.
 *
 * Pointer only: give the action a keyboard path (WCAG 2.1.1). On touch, set `touch-action`, `user-select: none` and
 * `-webkit-touch-callout: none` on the handle so the browser does not claim the press for a scroll, a selection or a
 * callout.
 */
export class HoldController implements Controller {
	private session: HoldSession | null = null;
	private pressed: HTMLElement | null = null;
	private suppressClick = false;
	private suppressTimer: ReturnType<typeof setTimeout> | undefined;

	private readonly drag: PointerDragController;
	private readonly click: Controller;
	private readonly interrupts: readonly Controller[];
	private readonly blur: Controller;

	constructor(private readonly config: HoldControllerConfig) {
		this.drag = new PointerDragController({
			getTarget: config.getTarget,
			capture: false,
			canStart: (event) => this.accepts(event),
			onStart: ({ event }) => this.start(event),
			onMove: ({ event, dx, dy }) => this.move(event, dx, dy),
			onEnd: ({ event, reason }) => (reason === 'release' ? this.release(event) : this.end(event)),
		});
		this.click = new EventListenerController({
			getTarget: config.getTarget,
			type: 'click',
			options: { capture: true },
			listener: (event) => {
				if (this.suppressClick && event.detail > 0) {
					this.suppressClick = false;
					event.preventDefault();
					event.stopImmediatePropagation();
				}
			},
		});
		this.interrupts = [
			new EventListenerController({
				getTarget: () => document,
				type: 'keydown',
				listener: (event) => {
					if (event.key === 'Escape') {
						this.cancel(event);
					}
				},
			}),
			new EventListenerController({
				getTarget: () => document,
				type: 'scroll',
				options: { capture: true, passive: true },
				listener: (event) => this.cancel(event),
			}),
		];
		this.blur = new EventListenerController({
			getTarget: () => window,
			type: 'blur',
			listener: (event) => {
				this.cancel(event);
				if (this.session) {
					this.drag.destroy();
					this.drag.attach();
				}
			},
		});
	}

	/** Whether a press is under way and not canceled, held or not. */
	get holding(): boolean {
		return this.session !== null && this.session.phase !== 'canceled';
	}

	/** Whether the pointer of the press is over the handle; `false` without a press. */
	get inside(): boolean {
		return this.holding && isOver(this.session!.handle, this.session!.last);
	}

	attach(): void {
		this.drag.attach();
		this.click.attach();
	}

	destroy(): void {
		this.drag.destroy();
		this.click.destroy();
		clearTimeout(this.suppressTimer);
		this.suppressClick = false;
	}

	private resolveHandle(target: EventTarget | null): HTMLElement | null {
		const element = target instanceof Element ? target : null;
		return this.config.getHandle ? this.config.getHandle(element) : this.config.getTarget();
	}

	private accepts(event: PointerEvent): boolean {
		const handle = this.resolveHandle(event.target);
		this.pressed =
			handle?.contains(event.target as Node) && this.config.canStart?.(event) !== false ? handle : null;
		return this.pressed !== null;
	}

	private start(event: PointerEvent): void {
		const handle = this.pressed!;
		const delay = this.config.delay ?? 500;
		clearTimeout(this.suppressTimer);
		this.suppressClick = false;
		this.session = {
			handle,
			phase: 'pending',
			last: event,
			timer: setTimeout(() => this.hold(), delay),
		};
		handle.setAttribute('data-holding', '');
		handle.style.setProperty('--hold-delay', `${delay}ms`);
		for (const listener of [...this.interrupts, this.blur]) {
			listener.attach();
		}
		this.config.onStart?.(event);
	}

	private hold(): void {
		const session = this.session!;
		session.phase = 'held';
		session.handle.setAttribute('data-held', '');
		this.config.onHold?.(session.last);
	}

	private move(event: PointerEvent, dx: number, dy: number): void {
		const session = this.session;
		if (!session || session.phase === 'canceled') {
			return;
		}
		session.last = event;
		if (session.phase === 'pending' && Math.hypot(dx, dy) > (this.config.tolerance ?? 10)) {
			this.cancel(event);
		}
	}

	private release(event: PointerEvent): void {
		const session = this.session!;
		if (session.phase !== 'pending') {
			this.suppressClick = true;
			this.suppressTimer = setTimeout(() => (this.suppressClick = false), 0);
		}
		if (session.phase !== 'canceled') {
			session.last = event;
			this.settle(session);
			this.config.onEnd?.({ reason: 'release', held: session.phase === 'held', event });
		}
		this.clear();
	}

	private end(event: Event): void {
		this.cancel(event);
		this.clear();
	}

	/** Forgets the press once its pointer is gone; the blur listener lives until then, past a cancel. */
	private clear(): void {
		this.session = null;
		this.blur.destroy();
	}

	private cancel(event: Event): void {
		const session = this.session;
		if (!session || session.phase === 'canceled') {
			return;
		}
		const held = session.phase === 'held';
		session.phase = 'canceled';
		this.settle(session);
		this.config.onEnd?.({ reason: 'cancel', held, event });
	}

	/** Stops the timer and the interrupt listeners and clears the handle's state; the session stays until the pointer ends. */
	private settle(session: HoldSession): void {
		clearTimeout(session.timer);
		session.handle.removeAttribute('data-holding');
		session.handle.removeAttribute('data-held');
		session.handle.style.removeProperty('--hold-delay');
		for (const listener of this.interrupts) {
			listener.destroy();
		}
	}
}

/**
 * Creates a `HoldController` that attaches when `host` connects and is destroyed when it disconnects.
 *
 * @example
 * ```ts
 * // in a RadiantElement subclass
 * createHoldController(this, {
 *   getTarget: () => this,
 *   getHandle: () => this.querySelector('[data-confirm]'),
 *   delay: 800,
 *   onHold: () => this.confirm(),
 * });
 * ```
 */
export function createHoldController(host: ControllerHost, config: HoldControllerConfig): HoldController {
	return bindController(host, new HoldController(config));
}
