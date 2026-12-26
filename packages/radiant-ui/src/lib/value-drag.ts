/**
 * How a pointer moves a knob or a slider: `absolute` sets the value where the pointer is, `relative` moves it from
 * where it was by the way the pointer goes.
 */
export type RuiValueDrag = 'absolute' | 'relative';

/** Pixels a pointer may stray from its press before a relative drag moves anything. */
const TREMBLE_PX = 3;
/** How much of its way a relative drag goes while Shift is held. */
const FINE = 0.1;

export type RelativeDragOptions = {
	/** Where the press was. */
	x: number;
	y: number;
	/** The position of the value at the press, from 0 to 1. */
	position: number;
	/** The pixels of a way `dx`, `dy` that count: positive towards the end of the range. */
	travel: (dx: number, dy: number) => number;
	/** The pixels that cover the whole range. */
	length: () => number;
};

export type RelativeDrag = {
	/** The new position, or `undefined` while the pointer only trembles. */
	move: (event: PointerEvent) => number | undefined;
	/** Goes on from `position`, as after a value was set from outside. */
	rebase: (position: number) => void;
};

/**
 * Follows one relative drag.
 *
 * @remarks
 * The way is added up from move to move on a position that no step rounds, so slow drags and drags with Shift get
 * there however large the step is, and Shift can be pressed and let go in the middle of one.
 */
export function createRelativeDrag({ x, y, position, travel, length }: RelativeDragOptions): RelativeDrag {
	let at = position;
	let last = { x, y };
	let isMoving = false;
	return {
		move: (event) => {
			isMoving ||= Math.abs(travel(event.clientX - x, event.clientY - y)) > TREMBLE_PX;
			if (!isMoving) return undefined;
			const way = travel(event.clientX - last.x, event.clientY - last.y) / (length() || 1);
			at = Math.min(1, Math.max(0, at + way * (event.shiftKey ? FINE : 1)));
			last = { x: event.clientX, y: event.clientY };
			return at;
		},
		rebase: (next) => {
			at = next;
		},
	};
}

/**
 * Calls `cancel` for Escape until the returned function is called.
 *
 * @remarks
 * It listens in the capture phase on the document and prevents the default, so that a dialog around the control
 * stays open.
 */
export function cancelOnEscape(cancel: () => void): () => void {
	const onKeydown = (event: KeyboardEvent) => {
		if (event.key !== 'Escape') return;
		event.preventDefault();
		event.stopPropagation();
		cancel();
	};
	document.addEventListener('keydown', onKeydown, true);
	return () => document.removeEventListener('keydown', onKeydown, true);
}
