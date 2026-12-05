const programFocusEvents = new WeakSet<Event>();

/**
 * Moves focus to `element` as Radiant itself, so the focus event it causes is told apart from the user's.
 *
 * @remarks
 * The one helper for focus the form's own code moves, such as `rui-form` focusing the first invalid field after a
 * failed submit. The browser dispatches the focus events before `focus()` returns, so the `focusin` it causes is
 * marked as it is dispatched, from a capture listener on `window` that lives only for the call, and
 * {@link isProgramFocus} answers for that event whenever it is judged, even in a later task after a handler stopped
 * it. Focus that moves any other way is the user's. A handler of the focus it moves may call `moveFocus` itself, as a
 * blur handler focusing another field does: each call marks only the events of its own call.
 */
export function moveFocus(element: HTMLElement): void {
	const mark = (event: Event) => programFocusEvents.add(event);
	window.addEventListener('focusin', mark, true);
	try {
		element.focus();
	} finally {
		window.removeEventListener('focusin', mark, true);
	}
}

/** Whether `event` is a `focusin` that {@link moveFocus} caused. */
export function isProgramFocus(event: Event): boolean {
	return programFocusEvents.has(event);
}
