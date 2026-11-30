/** Whether `element` lays out right to left, from its computed `direction`, so an inherited `dir="rtl"` counts. */
export function isRtl(element: Element): boolean {
	return getComputedStyle(element).direction === 'rtl';
}

/**
 * The arrow key as it reads in a left-to-right layout: ArrowLeft and ArrowRight swap when `element` is right to
 * left, and every other key stays as it is.
 *
 * @remarks For key handling that means previous and next, or collapse and expand, by Left and Right: map the key
 * first, then handle it as in a left-to-right layout.
 *
 * @example
 * ```ts
 * switch (logicalArrowKey(event.key, this)) {
 *   case 'ArrowRight': // next, whatever the direction
 * }
 * ```
 */
export function logicalArrowKey(key: string, element: Element): string {
	if (key !== 'ArrowLeft' && key !== 'ArrowRight') {
		return key;
	}
	if (!isRtl(element)) {
		return key;
	}
	return key === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
}
