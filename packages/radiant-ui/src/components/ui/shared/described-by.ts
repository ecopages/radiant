/**
 * Lists `id` in the `aria-describedby` of `element` in place of the ids that start with `prefix-`, and keeps every other
 * id. Without an `id` it only drops those, and it removes an attribute left empty.
 */
export function setDescribedById(element: Element, prefix: string, id: string | null | undefined): void {
	const current = element.getAttribute('aria-describedby')?.split(' ').filter(Boolean) ?? [];
	const next = current.filter((listed) => !listed.startsWith(`${prefix}-`));
	if (id && !next.includes(id)) {
		next.push(id);
	}

	if (next.length === 0) {
		element.removeAttribute('aria-describedby');
		return;
	}
	element.setAttribute('aria-describedby', next.join(' '));
}
