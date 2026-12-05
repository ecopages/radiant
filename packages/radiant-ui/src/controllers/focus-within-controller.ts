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
 * part of the root. The root is read on every event, so it may change while attached. Both listeners sit on
 * `document`, so a portaled popup needs no wiring of its own, and the controller needs nothing from the root but
 * its place in the tree.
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
 * `onEnter`; read it with `isFocused`. Leaves and enters keep the order the browser dispatches them in, so with
 * several controllers the leave of the element focus moved out of comes before the enter of the one it moved into.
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
	private readonly events: EventListenerController<Document, 'focusin' | 'focusout'>;
	private inside = false;

	constructor(private readonly config: FocusWithinControllerConfig) {
		this.events = new EventListenerController({
			getTarget: () => document,
			type: ['focusin', 'focusout'],
			listener: (event) => (event.type === 'focusin' ? this.onFocusIn(event) : this.onFocusOut(event)),
		});
	}

	/** Whether focus is within the root now: since the last enter, or at `attach()`, and until the last leave. */
	get isFocused(): boolean {
		return this.inside;
	}

	attach(): void {
		this.events.attach();
		this.inside = this.contains(document.activeElement);
	}

	destroy(): void {
		this.events.destroy();
		this.inside = false;
	}

	private contains(node: EventTarget | null): boolean {
		const root = this.config.getRoot();
		return root !== null && node instanceof Node && isWithin(root, node);
	}

	private onFocusIn(event: FocusEvent): void {
		if (event.target !== document.activeElement) {
			return;
		}
		if (this.contains(event.target)) {
			if (!this.inside) {
				this.inside = true;
				this.config.onEnter(event);
			}
		} else if (this.inside) {
			this.inside = false;
			this.config.onLeave(event);
		}
	}

	private onFocusOut(event: FocusEvent): void {
		if (!this.inside || !this.contains(event.target) || isWindowFocusLoss(event)) {
			return;
		}
		if (this.contains(event.relatedTarget)) {
			return;
		}
		this.inside = false;
		this.config.onLeave(event);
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
