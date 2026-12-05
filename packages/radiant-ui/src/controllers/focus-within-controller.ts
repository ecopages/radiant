import { bindController, type Controller, type ControllerHost } from './controller';
import { EventListenerController } from './event-listener-controller';
import { isWindowFocusLoss } from './focus-loss';
import { isWithin } from './portal-controller';

/** The element a `FocusWithinController` watches and what it calls back. */
export type FocusWithinControllerConfig = {
	/** The element whose focus is watched. `null` watches nothing, such as a node the view has not stamped yet. */
	getRoot: () => HTMLElement | null;
	/** Called once when focus comes in from outside the root. `event` is the `focusin` that brought it. */
	onEnter(event: FocusEvent): void;
	/** Called once when focus goes outside the root. `event` is the `focusout`, or the `focusin` elsewhere that settled it. */
	onLeave(event: FocusEvent): void;
};

/**
 * Reports one enter when focus comes into an element and one leave when it goes outside, however many elements
 * inside take focus in between.
 *
 * @remarks
 * Moving focus between the root's own descendants reports nothing, and neither does moving it into a node a
 * `PortalController` took out of the root, such as the popup of a select, and back (see `isWithin`): the popup is
 * part of the root. The root is read on every event, so it may change while attached. One pair of listeners on
 * `document` serves every attached controller, so a portaled popup needs no wiring of its own, and the controller
 * needs nothing from the root but its place in the tree.
 *
 * A `focusin` whose target is no longer `document.activeElement` is stale, as when a handler on an ancestor moved
 * focus on before the event reached the document: the move has its own event, which is the one that counts.
 *
 * A `focusout` with no `relatedTarget` while `document.activeElement` is still the element that blurred is the
 * window or tab losing focus, not a leave: the element gets focus back with the window. If focus then returns to
 * another element outside the root, the `focusin` there is what reports the leave. Focus that moves to nothing, as
 * a press on the page background does, is a leave.
 *
 * A press (`pointerdown`) that starts inside the root holds back the leave of focus that goes to nothing until the
 * press settles, because pressing a part that cannot take focus, such as a label, moves focus to nothing before the
 * label's activation focuses its control again. The press settles one task after its `click`, or earlier at the
 * next `pointerdown`, `keydown`, `focusin` or window blur; no timer settles it, so a press that gets no click keeps
 * the visit open until one of those; `pointerup` does not end it, since a click handler may still move focus before
 * the label's activation. Focus coming back inside the root from outside it or from nothing clears the press, and a move between its own descendants keeps it. When it settles and focus is inside the
 * root, the visit continues with no leave and no enter; otherwise the held leave runs then. A press that starts
 * outside every root, and focus that moves to another element, leave at once.
 *
 * A focus event is judged when it bubbles to the document, after the handlers of its ancestors, which may move focus
 * on. A handler above the root that stops the event does not hide it: it is judged in the next task, once its
 * dispatch is over, and dropped then if its target no longer holds focus.
 *
 * `attach()` takes the focus the root already holds, such as an `autofocus` element, as inside without calling
 * `onEnter`; read it with `isFocused`. A `focusin` is judged for every controller before any callback runs, and
 * every leave it settles runs before every enter, whatever order the controllers attached in: the leave of the
 * element focus moved out of comes before the enter of the one it moved into.
 *
 * @example
 * ```ts
 * const focus = new FocusWithinController({
 *   getRoot: () => field,
 *   onEnter: () => field.setAttribute('data-focused', ''),
 *   onLeave: () => field.removeAttribute('data-focused'),
 * });
 * focus.attach();
 * ```
 */
export class FocusWithinController implements Controller {
	private inside = false;
	/** Whether a press that started inside the root is still down, so focus going to nothing is not yet a leave. */
	private pressed = false;
	/** The `focusout` to nothing a press held back, until the press ends or focus comes back. */
	private held: FocusEvent | undefined;
	private readonly settler: Settler = {
		leave: (event) => {
			if (this.contains(event.target) && (this.held || !this.inside)) {
				this.pressed = false;
				this.held = undefined;
			}
			if (!this.inside || this.contains(event.target)) {
				return undefined;
			}
			this.inside = false;
			this.held = undefined;
			return () => this.config.onLeave(event);
		},
		enter: (event) => {
			if (this.inside || !this.contains(event.target)) {
				return undefined;
			}
			this.inside = true;
			return () => this.config.onEnter(event);
		},
		leaveFocusOut: (event) => {
			const staying = windowFocusLosses.has(event) || this.contains(event.relatedTarget);
			if (!this.inside || !this.contains(event.target) || staying) {
				return undefined;
			}
			if (this.pressed && event.relatedTarget === null) {
				this.held = event;
				return undefined;
			}
			this.inside = false;
			return () => this.config.onLeave(event);
		},
		press: (event) => {
			this.pressed = this.contains(event.target);
		},
		endPress: () => {
			const event = this.held;
			this.pressed = false;
			this.held = undefined;
			if (!event || !this.inside || this.contains(document.activeElement)) {
				return undefined;
			}
			this.inside = false;
			return () => this.config.onLeave(event);
		},
	};

	constructor(private readonly config: FocusWithinControllerConfig) {}

	/** Whether focus is within the root now: since the last enter, or at `attach()`, and until the last leave. */
	get isFocused(): boolean {
		return this.inside;
	}

	attach(): void {
		attached.add(this.settler);
		recorder.attach();
		events.attach();
		presses.attach();
		windowBlur.attach();
		this.inside = this.contains(document.activeElement);
	}

	destroy(): void {
		this.pressed = false;
		this.held = undefined;
		attached.delete(this.settler);
		if (attached.size === 0) {
			recorder.destroy();
			events.destroy();
			clearTimeout(pendingTimer);
			pendingTimer = undefined;
			pending = [];
			presses.destroy();
			windowBlur.destroy();
			clearTimeout(clickTimer);
		}
		this.inside = false;
	}

	private contains(node: EventTarget | null): boolean {
		const root = this.config.getRoot();
		return root !== null && node instanceof Node && isWithin(root, node);
	}
}

/**
 * What the shared listeners ask of a controller: each judges the event, changes its own state, and returns the
 * callback to run, so every controller is judged before any callback runs.
 */
type Settler = {
	leave(event: FocusEvent): (() => void) | undefined;
	enter(event: FocusEvent): (() => void) | undefined;
	leaveFocusOut(event: FocusEvent): (() => void) | undefined;
	press(event: PointerEvent): void;
	endPress(): (() => void) | undefined;
};

/** The attached controllers, in attach order, which the one pair of document listeners below serves. */
const attached = new Set<Settler>();

/**
 * Judges one `focusin` or `focusout` for every attached controller.
 *
 * @remarks
 * A `focusin` is judged for all controllers before any callback runs, and every leave runs before every enter, so
 * the order the store hears the visits in does not depend on which controller attached first: the field that
 * focus left reports its leave before the field it moved into reports its enter. A leave may move focus on, so
 * focus is read again before each enter and an enter is dropped once its target no longer holds focus; the move
 * has its own `focusin`.
 */
function settle(event: FocusEvent): void {
	const settlers = [...attached];
	if (event.type === 'focusout') {
		run(settlers.map((settler) => settler.leaveFocusOut(event)));
	} else if (event.target === document.activeElement) {
		run(settlers.map((settler) => settler.leave(event)));
		for (const settler of settlers) {
			if (event.target !== document.activeElement) {
				break;
			}
			settler.enter(event)?.();
		}
	}
}

/**
 * The `focusout` events that were the window or tab losing focus, read when they were dispatched: an event judged
 * later, because a handler stopped it, would otherwise see the element focused again and mistake a blur for it.
 */
const windowFocusLosses = new WeakSet<FocusEvent>();

/** The focus events the capture phase has seen and no controller has judged yet, in dispatch order. */
let pending: FocusEvent[] = [];
let pendingTimer: ReturnType<typeof setTimeout> | undefined;

/**
 * Judges `event`, and first the events before it whose dispatch is over, which a handler stopped before they
 * reached the document.
 */
function settleRecorded(event: FocusEvent): void {
	const index = pending.indexOf(event);
	if (index < 0) {
		return;
	}
	const ready = pending
		.slice(0, index + 1)
		.filter((candidate) => candidate === event || candidate.eventPhase === Event.NONE);
	pending = pending.filter((candidate) => !ready.includes(candidate));
	ready.forEach(settle);
}

/** Judges what a handler that stopped the event kept from the document's bubble phase, once its dispatch is over. */
function settleStopped(): void {
	const stopped = pending;
	pending = [];
	pendingTimer = undefined;
	stopped.forEach(settle);
}

/**
 * The listeners that judge focus for every attached controller: the capture phase records each event, and the
 * document's bubble phase judges it.
 *
 * @remarks
 * Judging waits for the bubble phase, so a handler on an ancestor of the root that moves focus on has done so
 * before the event is judged, and the move has its own event. The capture phase exists for the event a handler
 * above the root stops before it bubbles to the document: that event is judged in the next task, once its dispatch
 * is over, and dropped then if its target no longer holds focus. A handler that stops a focus event accepts that it
 * is judged late.
 */
const recorder = new EventListenerController<Document, 'focusin' | 'focusout'>({
	getTarget: () => document,
	type: ['focusin', 'focusout'],
	options: { capture: true },
	listener: (event) => {
		if (event.type === 'focusout' && isWindowFocusLoss(event)) {
			windowFocusLosses.add(event);
		}
		pending.push(event);
		pendingTimer ??= setTimeout(settleStopped, 0);
	},
});

const events = new EventListenerController<Document, 'focusin' | 'focusout'>({
	getTarget: () => document,
	type: ['focusin', 'focusout'],
	listener: settleRecorded,
});

let clickTimer: ReturnType<typeof setTimeout> | undefined;

/** Runs the leaves a press held back, and ends the press for every controller. */
function endPress(): void {
	clearTimeout(clickTimer);
	run([...attached].map((settler) => settler.endPress()));
}

/**
 * The listeners that let a press inside a root hold back the leave of focus that goes to nothing.
 *
 * @remarks
 * Pressing a part of a root that cannot take focus, such as a label, moves focus to nothing before the label's
 * activation focuses its control again. The held leave settles one task after `click`, because the label's
 * activation runs in the click's task, or earlier at the next `pointerdown`, `keydown` or loss of window focus,
 * or a `focusin`, which settles it as it settles any leave. No timer settles it: a press that gets no click keeps
 * the visit open until one of those, because a timer has no order against the tasks of the user's input and a
 * click that came late would split the visit. The listeners run in the capture phase, so a handler that stops
 * the event does not hide the press.
 */
const presses = new EventListenerController<Document, 'pointerdown' | 'click' | 'keydown'>({
	getTarget: () => document,
	type: ['pointerdown', 'click', 'keydown'],
	options: { capture: true },
	listener: (event) => {
		if (event instanceof PointerEvent && event.type === 'pointerdown') {
			endPress();
			attached.forEach((settler) => settler.press(event));
		} else if (event.type === 'click') {
			clearTimeout(clickTimer);
			clickTimer = setTimeout(endPress, 0);
		} else {
			endPress();
		}
	},
});

const windowBlur = new EventListenerController<Window, 'blur'>({
	getTarget: () => window,
	type: 'blur',
	listener: endPress,
});

function run(callbacks: ReadonlyArray<(() => void) | undefined>): void {
	for (const callback of callbacks) {
		callback?.();
	}
}

/**
 * Creates a `FocusWithinController` that attaches when `host` connects and is destroyed when it disconnects.
 *
 * @example
 * ```ts
 * // in a RadiantElement subclass
 * createFocusWithinController(this, {
 *   getRoot: () => this,
 *   onEnter: () => this.toggleAttribute('data-focused', true),
 *   onLeave: () => this.toggleAttribute('data-focused', false),
 * });
 * ```
 */
export function createFocusWithinController(
	host: ControllerHost,
	config: FocusWithinControllerConfig,
): FocusWithinController {
	return bindController(host, new FocusWithinController(config));
}
