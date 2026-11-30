import { bindController, type Controller, type ControllerHost } from './controller';
import { createVelocityTracker } from './momentum';
import { PointerDragController, type PointerDragInfo } from './pointer-drag-controller';
import { resolveSwipeDirection, type SwipeDirection, type SwipeOptions, type SwipeVelocity } from './swipe-direction';

/** The target, thresholds and callback of a `SwipeController`. */
export type SwipeControllerConfig = SwipeOptions & {
	/** Resolved on every `attach()`; `null` listens to nothing. */
	getTarget: () => HTMLElement | null;
	/** Limits gestures to this element's subtree, resolved on every press; see `PointerDragControllerConfig.getHandle`. */
	getHandle?: () => Element | null;
	/** A gesture that starts on a target this returns `true` for is ignored, such as a button inside the surface. */
	exclude?: (target: EventTarget | null) => boolean;
	/** Called on the pointer-up that ends a swipe, with the direction of travel from the press point. */
	onSwipe: (direction: SwipeDirection, event: PointerEvent) => void;
};

/**
 * Reports a swipe on an element: a primary-button press, travel past a threshold, and a release.
 *
 * @remarks
 * Built on `PointerDragController` with capture off: the press, the single followed pointer and the end are its,
 * and its listeners sit on `document`, so a release outside the element still ends the gesture. Reports once, on
 * release; it does not follow the pointer. A surface that moves with the pointer (the toast)
 * needs a `PointerDragController`. `minVelocity` lets a short fast flick count; the speed is the release velocity
 * from a `createVelocityTracker` per axis fed on press, every move and release, so a pause before the flick does not
 * slow it down. A pointer cancel or `destroy()` drops the gesture. Touch pointers are captured implicitly by the
 * browser.
 */
export class SwipeController implements Controller {
	private readonly drag: PointerDragController;
	private readonly trackX = createVelocityTracker();
	private readonly trackY = createVelocityTracker();

	constructor(private readonly config: SwipeControllerConfig) {
		this.drag = new PointerDragController({
			getTarget: config.getTarget,
			getHandle: config.getHandle,
			capture: false,
			canStart: (event) => !config.exclude?.(event.target),
			onStart: (info) => {
				this.trackX.reset();
				this.trackY.reset();
				this.sample(info);
			},
			onMove: (info) => this.sample(info),
			onEnd: (info) => {
				if (info.reason !== 'release') {
					return;
				}
				this.sample(info);
				const time = info.event.timeStamp;
				const velocity = { x: this.trackX.velocity(time), y: this.trackY.velocity(time) };
				const direction = this.resolveDirection(info.dx, info.dy, velocity);
				if (direction) {
					config.onSwipe(direction, info.event);
				}
			},
		});
	}

	attach(): void {
		this.drag.attach();
	}

	destroy(): void {
		this.drag.destroy();
	}

	/**
	 * Decides which swipe, if any, a gesture was. Runs on the pointer-up of the followed pointer, with the travel from the press point and the release velocity in px per ms.
	 *
	 * @remarks Override to change what counts as a swipe. Return `null` for no swipe; the default is `resolveSwipeDirection` with the configured `axis`, `threshold`, `minVelocity` and `dominance`. `velocity` is measured over the moves just before the release, `0` on an axis where the pointer had stopped.
	 */
	protected resolveDirection(dx: number, dy: number, velocity: SwipeVelocity): SwipeDirection | null {
		return resolveSwipeDirection(dx, dy, {
			axis: this.config.axis,
			threshold: this.config.threshold,
			minVelocity: this.config.minVelocity,
			dominance: this.config.dominance,
			velocity,
		});
	}

	/**
	 * @remarks
	 * Feeds the coalesced samples of a move: a browser sends one `pointermove` per frame, and a quick flick after a
	 * pause can fit in one, so only its raw samples carry the speed. A browser without `getCoalescedEvents`, and a
	 * synthetic event, give the event itself.
	 */
	private sample({ event }: PointerDragInfo): void {
		const coalesced = 'getCoalescedEvents' in event ? event.getCoalescedEvents() : [];
		for (const sample of coalesced.length > 0 ? coalesced : [event]) {
			this.trackX.add(sample.timeStamp, sample.clientX);
			this.trackY.add(sample.timeStamp, sample.clientY);
		}
	}
}

/**
 * Creates a `SwipeController` that attaches when `host` connects and is destroyed when it disconnects.
 *
 * @example
 * ```ts
 * // in a RadiantElement subclass
 * createSwipeController(this, {
 *   getTarget: () => this,
 *   onSwipe: (direction) => (direction === 'left' ? this.next() : this.previous()),
 * });
 * ```
 */
export function createSwipeController(host: ControllerHost, config: SwipeControllerConfig): SwipeController {
	return bindController(host, new SwipeController(config));
}
