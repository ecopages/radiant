import { bindController, type Controller, type ControllerHost } from './controller';
import { EventListenerController } from './event-listener-controller';
import { notePreviewClosed, notePreviewOpened, resolvePreviewOpenDelay } from './hover-warmup';

/** What asked for the surface: the pointer resting on its trigger, or focus moving into it. */
export type HoverIntentReason = 'pointer' | 'focus';

/** The elements, timing and callbacks of a `HoverIntentController`. */
export type HoverIntentControllerConfig = {
	/** The element that holds every trigger; resolved on every `attach()`. */
	getTarget: () => HTMLElement | null;
	/**
	 * The trigger that `element` is or sits in, or `null` when it belongs to none. Default: the target.
	 *
	 * @remarks For several triggers in one target, such as `(element) => element.closest('[data-trigger]')`.
	 */
	getTrigger?: (element: Element) => HTMLElement | null;
	/** The surface the triggers open, wherever it is mounted while open. */
	getSurface: () => HTMLElement | null;
	/** The trigger whose surface is open, or `null` while all are closed. */
	getOpenTrigger: () => HTMLElement | null;
	/** Whether the pointer and focus open and close anything now. Default: always. */
	getEnabled?: () => boolean;
	/** Milliseconds before opening. `0` opens at once. */
	getDelay: () => number;
	/** Milliseconds before closing after the pointer or focus leaves. `0` closes at once. */
	getCloseDelay: () => number;
	/** Whether focus moving into a trigger opens its surface, and leaving closes it. Default: `true`. */
	openOnFocus?: boolean;
	/**
	 * Whether to open at once while another surface that shares the warmup is open or has just closed.
	 *
	 * @remarks The warmup is shared by the page. Default: `false`.
	 */
	sharesWarmup?: boolean;
	onOpen: (trigger: HTMLElement, reason: HoverIntentReason) => void;
	onClose: () => void;
};

const HAS_KEYBOARD_FOCUS = ':focus-visible, :has(:focus-visible)';

/**
 * Decides when a surface opens and closes as the pointer or focus moves over its trigger.
 *
 * @remarks
 * Owns the timing only: the owner keeps the open state, and calls `attach()` again after it changes, so the
 * controller follows a surface that a portal moved out of the target.
 *
 * Moving from the trigger to the surface keeps it open, across a gap too when the pointer arrives within the close
 * delay. The pointer leaving does not close a surface that holds keyboard focus, or, with `openOnFocus`, whose trigger
 * does. Touch is ignored, because it has no hover: open on a press or a long press instead. A disconnect clears every
 * timer.
 */
export class HoverIntentController implements Controller {
	private timer: ReturnType<typeof setTimeout> | undefined;
	private dismissed = false;
	private countsAsOpen = false;
	private readonly listeners: readonly Controller[];

	constructor(private readonly config: HoverIntentControllerConfig) {
		const listen = (getTarget: () => HTMLElement | null) =>
			new EventListenerController({
				getTarget,
				type: ['pointerenter', 'pointerleave', 'focusin', 'focusout'],
				options: { capture: true },
				listener: (event) => this.handle(event as PointerEvent | FocusEvent),
			});
		this.listeners = [
			listen(config.getTarget),
			listen(() => {
				const surface = this.getOpenSurface();
				return config.getTarget()?.contains(surface) ? null : surface;
			}),
		];
	}

	attach(): void {
		for (const listener of this.listeners) {
			listener.attach();
		}
		this.countOpen(this.config.getOpenTrigger() !== null);
	}

	destroy(): void {
		for (const listener of this.listeners) {
			listener.destroy();
		}
		this.cancel();
		this.dismissed = false;
		this.countOpen(false);
	}

	/** Forgets a pending open or close. Call it when the owner opens or closes for another reason, such as a click. */
	cancel(): void {
		clearTimeout(this.timer);
	}

	/** Closes after the close delay, unless the pointer or focus comes back first. */
	scheduleClose(): void {
		this.cancel();
		if (this.config.getOpenTrigger()) {
			this.run(this.config.getCloseDelay(), () => this.config.onClose());
		}
	}

	/**
	 * Ignores focus until the pointer or focus has left the trigger.
	 *
	 * @remarks For Escape: returning focus to the trigger must not open the surface again, and that `focusin` can come
	 * later than the keydown when the window is not focused.
	 */
	dismiss(): void {
		this.cancel();
		this.dismissed = true;
	}

	private getOpenSurface(): HTMLElement | null {
		return this.config.getOpenTrigger() && this.config.getSurface();
	}

	private resolveTrigger(element: Element): HTMLElement | null {
		return this.config.getTrigger ? this.config.getTrigger(element) : this.config.getTarget();
	}

	private handle(event: PointerEvent | FocusEvent): void {
		if (this.config.getEnabled?.() === false) {
			return;
		}
		const target = event.target as Element;
		const surface = this.getOpenSurface();
		const inSurface = surface?.contains(target) === true;
		const trigger = inSurface ? this.config.getOpenTrigger() : this.resolveTrigger(target);

		if (!trigger) {
			return;
		}

		if (event.type === 'focusin' || event.type === 'focusout') {
			this.handleFocus(event, trigger, inSurface);
		} else if ((event as PointerEvent).pointerType !== 'touch' && (target === surface || target === trigger)) {
			this.handlePointer(event, trigger, target === surface);
		}
	}

	private handlePointer(event: PointerEvent | FocusEvent, trigger: HTMLElement, onSurface: boolean): void {
		if (event.type === 'pointerenter') {
			if (onSurface) {
				this.cancel();
			} else {
				this.scheduleOpen(trigger, 'pointer');
			}
			return;
		}
		if (this.isInside(event.relatedTarget, trigger)) {
			return;
		}
		this.dismissed = false;
		if (!this.holdsKeyboardFocus(trigger)) {
			this.scheduleClose();
		}
	}

	private handleFocus(event: PointerEvent | FocusEvent, trigger: HTMLElement, inSurface: boolean): void {
		if (this.config.openOnFocus === false || this.isInside(event.relatedTarget, trigger)) {
			return;
		}
		if (event.type === 'focusout') {
			this.dismissed = false;
			this.scheduleClose();
		} else if (inSurface) {
			this.cancel();
		} else if (!this.dismissed) {
			this.scheduleOpen(trigger, 'focus');
		}
	}

	private isInside(node: EventTarget | null, trigger: HTMLElement): boolean {
		return node instanceof Node && (trigger.contains(node) || this.getOpenSurface()?.contains(node) === true);
	}

	private holdsKeyboardFocus(trigger: HTMLElement): boolean {
		return (
			this.getOpenSurface()?.matches(HAS_KEYBOARD_FOCUS) === true ||
			(this.config.openOnFocus !== false && trigger.matches(HAS_KEYBOARD_FOCUS))
		);
	}

	private scheduleOpen(trigger: HTMLElement, reason: HoverIntentReason): void {
		this.cancel();
		if (this.config.getOpenTrigger() === trigger) {
			return;
		}
		const delay = this.config.getDelay();
		this.run(this.config.sharesWarmup ? resolvePreviewOpenDelay(delay) : delay, () =>
			this.config.onOpen(trigger, reason),
		);
	}

	private run(delay: number, action: () => void): void {
		if (delay > 0) {
			this.timer = setTimeout(action, delay);
		} else {
			action();
		}
	}

	private countOpen(open: boolean): void {
		if (!this.config.sharesWarmup || open === this.countsAsOpen) {
			return;
		}
		this.countsAsOpen = open;
		if (open) {
			notePreviewOpened();
		} else {
			notePreviewClosed();
		}
	}
}

/**
 * Creates a `HoverIntentController` that attaches when `host` connects and is destroyed when it disconnects.
 *
 * @example
 * ```ts
 * // in a RadiantElement subclass
 * private readonly hover = createHoverIntentController(this, {
 *   getTarget: () => this,
 *   getSurface: () => this.surface,
 *   getOpenTrigger: () => (this.open ? this : null),
 *   getDelay: () => 200,
 *   getCloseDelay: () => 100,
 *   onOpen: () => this.setOpen(true), // which calls this.hover.attach() once open
 *   onClose: () => this.setOpen(false),
 * });
 * ```
 */
export function createHoverIntentController(
	host: ControllerHost,
	config: HoverIntentControllerConfig,
): HoverIntentController {
	return bindController(host, new HoverIntentController(config));
}
