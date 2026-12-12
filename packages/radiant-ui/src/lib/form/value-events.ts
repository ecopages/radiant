import type { ControllerHost } from '../../controllers/controller';
import type { PointerDragEndReason } from '../../controllers/pointer-drag-controller';
import { createEventListenerController } from '../../controllers/event-listener-controller';

/**
 * Announce a value change on a form control host with the platform's own events.
 *
 * @remarks Call it after the host holds the new `value` and has called `setValidity`, so
 * a listener reads fresh state from `event.target`. `input` is the user changing the value
 * and `change` is the user committing it; a discrete interaction passes `commit` to get
 * both back to back. The events carry no detail unless `source` is given (see `emitInput`).
 * Programmatic writes (a property, an attribute, a store write, reset, restore) dispatch nothing.
 */
export function emitValueEvents(host: HTMLElement, options: { commit: boolean; source?: RuiInputSource }): void {
	emitInput(host, options.source);
	if (options.commit) {
		emitChange(host);
	}
}

/** What drove an `input`: a pointer drag (including the restore of a cancelled drag) or a key. */
export type RuiInputSource = 'pointer' | 'keyboard';

/** The `detail` of an `input` that names its source. */
export type RuiInputDetail = { source: RuiInputSource };

/** The `detail` of `drag-start`: the pointer and the value before the press moved it. */
export type RuiDragStartDetail<Value> = { pointerId: number; value: Value };

/**
 * The `detail` of `drag-end`.
 *
 * @remarks
 * `before` is the value when the drag started and `value` the value the host holds as the drag ends. For a
 * `cancel`, `value` is still the dragged value: the restoring `input` follows and puts `before` back.
 */
export type RuiDragEndDetail<Value> = {
	pointerId: number;
	reason: PointerDragEndReason;
	before: Value;
	value: Value;
};

/**
 * The user changed the value: a bubbling, composed `input`.
 *
 * @remarks
 * Without `source` it is an `InputEvent` with no detail, as every form control dispatches. With `source` it is
 * a `CustomEvent` whose `detail` is `{ source }`, because a `UIEvent` detail is a number and cannot carry it.
 * That drops the `InputEvent` fields (`inputType`, `data`, `isComposing`), which a value control never set.
 */
export function emitInput(host: HTMLElement, source?: RuiInputSource): void {
	host.dispatchEvent(
		source
			? new CustomEvent<RuiInputDetail>('input', { bubbles: true, composed: true, detail: { source } })
			: new InputEvent('input', { bubbles: true, composed: true }),
	);
}

/** A pointer drag was accepted: a bubbling, composed `drag-start`. */
export function emitDragStart<Value>(host: HTMLElement, detail: RuiDragStartDetail<Value>): void {
	host.dispatchEvent(new CustomEvent('drag-start', { bubbles: true, composed: true, detail }));
}

/** A pointer drag ended, however it ended: a bubbling, composed `drag-end`. */
export function emitDragEnd<Value>(host: HTMLElement, detail: RuiDragEndDetail<Value>): void {
	host.dispatchEvent(new CustomEvent('drag-end', { bubbles: true, composed: true, detail }));
}

/** The user committed the value: a bubbling `change` with no detail. */
export function emitChange(host: HTMLElement): void {
	host.dispatchEvent(new Event('change', { bubbles: true }));
}

/**
 * Stop the `input` and `change` events that start inside a host, so only the host's own
 * events leave it.
 *
 * @remarks One bubble listener on the host ends the event when its `target` is not the host
 * itself, so a part that is re-rendered or added later is covered too. `except` names query
 * inputs, such as a combobox text box, whose events are not the value and stay visible to the
 * page. A capture listener on an ancestor still sees the inner event, which is why a consumer
 * acts only when `event.target` is the control host (or, for a wrapper or group, one of its
 * member native inputs).
 */
export function stopInnerValueEvents<T extends HTMLElement & ControllerHost>(
	host: T,
	options: { except?: string } = {},
) {
	return createEventListenerController(host, {
		getTarget: () => host,
		type: ['input', 'change'],
		listener: (event) => {
			const target = event.target;
			if (target === host || !(target instanceof Element) || !host.contains(target)) {
				return;
			}
			if (options.except && target.closest(options.except)) {
				return;
			}
			event.stopPropagation();
		},
	});
}
