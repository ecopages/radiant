import { needsUniqueId, uniqueId, uniqueIdPattern } from '@/lib/unique-id';

const ID_PREFIX = 'rui-tag-selected';
/** The id of a group's `Selected` text: its {@link uniqueId}, so an authored id that only shares the prefix is kept. */
const SELECTED_ID = uniqueIdPattern(ID_PREFIX);
const DESCRIPTION_ATTR = 'data-rui-selected-description';

/**
 * Lists a hidden `Selected` text first in the `aria-describedby` of a selected tag that has one, and takes it back.
 *
 * @param host - The tag group, which holds the text: inside a tag it would become part of the tag's value and name.
 *
 * @remarks `aria-description`, where a selected tag says so otherwise, is ignored while `aria-describedby` describes the
 * element. A tag with nothing else in `aria-describedby` gets none, so its `aria-description` is read whole.
 */
export function syncSelectedDescription(host: Element, tag: Element, selected: boolean): void {
	const current = tag.getAttribute('aria-describedby');
	const listed = current?.split(' ').filter(Boolean) ?? [];
	const others = listed.filter((id) => !SELECTED_ID.test(id));

	if (!selected || others.length === 0) {
		if (others.length === listed.length) return;
		if (others.length > 0) tag.setAttribute('aria-describedby', others.join(' '));
		else tag.removeAttribute('aria-describedby');
		return;
	}

	let description = Array.from(host.children).find((child) => child.hasAttribute(DESCRIPTION_ATTR));
	if (!description) {
		description = host.ownerDocument.createElement('span');
		description.setAttribute('id', uniqueId(ID_PREFIX));
		description.setAttribute(DESCRIPTION_ATTR, '');
		description.setAttribute('hidden', '');
		description.textContent = 'Selected';
		host.appendChild(description);
	} else if (needsUniqueId(description)) {
		description.setAttribute('id', uniqueId(ID_PREFIX));
	}
	const next = [description.id, ...others].join(' ');
	if (current !== next) tag.setAttribute('aria-describedby', next);
}
