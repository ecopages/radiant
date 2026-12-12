import type { PointerDragEndReason } from '../controllers/pointer-drag-controller';

/** The `detail` of `rui-drag-start`: the pointer and the value before the press moved it. */
export type RuiDragStartDetail<Value> = { pointerId: number; value: Value };

/**
 * The `detail` of `rui-drag-end`.
 *
 * @remarks
 * `before` is the value when the drag started and `value` the value the host holds as the drag ends. For a
 * `cancel` that restores the value, `value` is still the dragged value: the restoring `input` follows and puts
 * `before` back. `reason` is the drag controller's own end reason; `destroy` means the host was torn down mid-drag.
 */
export type RuiDragEndDetail<Value> = {
	pointerId: number;
	reason: PointerDragEndReason;
	before: Value;
	value: Value;
};

/**
 * A pointer drag was accepted: a bubbling, composed `rui-drag-start`.
 *
 * @remarks Call it from the drag controller's `onStart`, before the press moves the value.
 */
export function emitDragStart<Value>(host: HTMLElement, detail: RuiDragStartDetail<Value>): void {
	host.dispatchEvent(new CustomEvent('rui-drag-start', { bubbles: true, composed: true, detail }));
}

/**
 * A pointer drag ended, however it ended: a bubbling, composed `rui-drag-end`.
 *
 * @remarks Call it once from the drag controller's `onEnd`, before any `input` that restores a cancelled drag and before a `change`.
 */
export function emitDragEnd<Value>(host: HTMLElement, detail: RuiDragEndDetail<Value>): void {
	host.dispatchEvent(new CustomEvent('rui-drag-end', { bubbles: true, composed: true, detail }));
}
