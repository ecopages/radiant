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
	private readonly settler: Settler = {
		leave: (event) => {
			if (!this.inside || this.contains(event.target)) {
				return undefined;
			}
			this.inside = false;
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
			const staying = isWindowFocusLoss(event) || this.contains(event.relatedTarget);
			if (!this.inside || !this.contains(event.target) || staying) {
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
		events.attach();
		this.inside = this.contains(document.activeElement);
	}

	destroy(): void {
		attached.delete(this.settler);
		if (attached.size === 0) {
			events.destroy();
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
};

/** The attached controllers, in attach order, which the one pair of document listeners below serves. */
const attached = new Set<Settler>();

/**
 * The one `focusin` and `focusout` listener pair for every attached controller.
 *
 * @remarks
 * A `focusin` is judged for all controllers before any callback runs, and every leave runs before every enter, so
 * the order the store hears the visits in does not depend on which controller attached first: the field that
 * focus left reports its leave before the field it moved into reports its enter.
 */
const events = new EventListenerController<Document, 'focusin' | 'focusout'>({
	getTarget: () => document,
	type: ['focusin', 'focusout'],
	listener: (event) => {
		const settlers = [...attached];
		if (event.type === 'focusout') {
			run(settlers.map((settler) => settler.leaveFocusOut(event)));
		} else if (event.target === document.activeElement) {
			run([
				...settlers.map((settler) => settler.leave(event)),
				...settlers.map((settler) => settler.enter(event)),
			]);
		}
	},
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
