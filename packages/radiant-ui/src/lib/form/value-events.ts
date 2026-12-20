import type { ControllerHost } from '../../controllers/controller';
import { createEventListenerController } from '../../controllers/event-listener-controller';

/**
 * Announce a value change on a form control host with the platform's own events.
 *
 * @remarks Call it after the host holds the new `value` and has called `setValidity`, so
 * a listener reads fresh state from `event.target`. `input` is the user changing the value
 * and `change` is the user committing it; a discrete interaction passes `commit` to get
 * both back to back. The events carry no detail. Programmatic writes (a property, an
 * attribute, a store write, reset, restore) dispatch nothing.
 */
export function emitValueEvents(host: HTMLElement, options: { commit: boolean }): void {
	emitInput(host);
	if (options.commit) {
		emitChange(host);
	}
}

/** The user changed the value: a bubbling, composed `input` with no detail. */
export function emitInput(host: HTMLElement): void {
	host.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
}

/** The user committed the value: a bubbling `change` with no detail. */
export function emitChange(host: HTMLElement): void {
	host.dispatchEvent(new Event('change', { bubbles: true }));
}

/**
 * End the `input` and `change` events that start inside a host before they reach it, so a listener on the host or
 * above it hears only the host's own.
 *
 * @remarks A listener on the host cannot hide an event from the host's other listeners, so the host, in the capture
 * phase, ends the event on its child that holds the target. Listeners below, the event's own element included, run
 * first. `except` names query inputs, such as a combobox text box, whose events are not the value and stay visible to
 * the page. A capture listener on an ancestor still sees the inner event, which is why a consumer acts only when
 * `event.target` is the control host (or, for a wrapper or group, one of its member native inputs). The host reads a
 * child control's commit through `onChange`, since a listener on the host no longer receives it. The child keeps one
 * listener per type that ends only the events the host marked, so an excluded event that crosses the same child while
 * a marked one dispatches, such as a search its handler runs, still reaches the host.
 */
export function stopInnerValueEvents<T extends HTMLElement & ControllerHost>(
	host: T,
	options: { except?: string; onChange?: (event: Event) => void } = {},
) {
	const inner = new WeakSet<Event>();
	const end = (event: Event): void => {
		if (!inner.has(event) || !event.composedPath().includes(host)) {
			return;
		}
		event.stopPropagation();
		if (event.type === 'change') {
			options.onChange?.(event);
		}
	};
	return createEventListenerController(host, {
		getTarget: () => host,
		type: ['input', 'change'],
		options: { capture: true },
		listener: (event) => {
			inner.delete(event);
			const target = event.target;
			if (target === host || !(target instanceof Element) || !host.contains(target)) {
				return;
			}
			if (options.except && target.closest(options.except)) {
				return;
			}
			const path = event.composedPath();
			inner.add(event);
			path[path.indexOf(host) - 1]?.addEventListener(event.type, end);
		},
	});
}
