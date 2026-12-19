/**
 * Lists `ids` in the `aria-describedby` of `element`, after the ids it keeps, in place of those `isReplaced` picks. It
 * removes an attribute left empty.
 */
export function replaceDescribedByIds(
	element: Element,
	isReplaced: (id: string) => boolean,
	ids: readonly string[],
): void {
	const current = element.getAttribute('aria-describedby')?.split(' ').filter(Boolean) ?? [];
	const next = current.filter((listed) => !isReplaced(listed));
	next.push(...ids.filter((id) => !next.includes(id)));

	if (next.length === 0) {
		element.removeAttribute('aria-describedby');
		return;
	}
	element.setAttribute('aria-describedby', next.join(' '));
}
