/**
 * Whether a `focusout` is the browser window or tab losing focus rather than focus moving away from an element.
 *
 * @remarks
 * A `focusout` with no `relatedTarget` while `document.activeElement` is still the element that blurred is a window
 * blur or tab switch: the element keeps focus and gets it back when the window does. Focus that moves to nothing
 * (a press on the page background) leaves `document.activeElement` on `document.body` instead.
 */
export function isWindowFocusLoss(event: FocusEvent): boolean {
	return event.relatedTarget === null && document.activeElement === event.target;
}
