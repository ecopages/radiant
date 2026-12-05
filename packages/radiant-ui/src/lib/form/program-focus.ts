let depth = 0;

/**
 * Moves focus to `element` as Radiant itself, so the focus event it causes is told apart from the user's.
 *
 * @remarks
 * The one helper for focus the form's own code moves, such as `rui-form` focusing the first invalid field after a
 * failed submit. The browser dispatches the focus events before `focus()` returns, so {@link isMovingFocus} is true
 * while `rui-field` handles the `focusin` it causes and the focus is reported with the source `program`. Focus
 * that moves any other way is the user's. A handler of the focus it moves may call `moveFocus` itself, as a blur
 * handler focusing another field does, so the mark is a depth that each call restores, never a flag the inner call
 * clears for the outer one.
 */
export function moveFocus(element: HTMLElement): void {
	depth += 1;
	try {
		element.focus();
	} finally {
		depth -= 1;
	}
}

/** Whether focus is being moved by {@link moveFocus} right now. */
export function isMovingFocus(): boolean {
	return depth > 0;
}
