import { uniqueId } from '@/lib/unique-id';

/** Marks the element that holds an option's description. */
export const OPTION_DESCRIPTION_SELECTOR = '[data-option-description]';

const ID_PREFIX = 'rui-option-description';

/**
 * Lists the description of an option in the `aria-describedby` of its control, and drops the ids it wrote for a
 * description that is gone.
 *
 * @param control - The native radio or checkbox input, or the `[role="option"]` element.
 * @param option - The element that holds the description: the input's `<label>`, or the option itself.
 *
 * @remarks The hosts write the id and the link, not the views: a client render of a view would replace the ids the
 * server wrote. An id already in the markup is kept, as is every other id the attribute lists.
 */
export function linkOptionDescription(control: Element, option: Element | null): void {
	const description = option?.querySelector(OPTION_DESCRIPTION_SELECTOR);
	if (description && !description.getAttribute('id')) {
		description.setAttribute('id', uniqueId(ID_PREFIX));
	}

	const current = control.getAttribute('aria-describedby')?.split(' ').filter(Boolean) ?? [];
	const next = current.filter((id) => !id.startsWith(`${ID_PREFIX}-`));
	const id = description?.getAttribute('id');
	if (id && !next.includes(id)) {
		next.push(id);
	}

	if (next.length === 0) {
		control.removeAttribute('aria-describedby');
		return;
	}
	control.setAttribute('aria-describedby', next.join(' '));
}

/** Links the description of each `[role="option"]`, which is both the control and the holder of its description. */
export function linkListboxOptionDescriptions(options: Iterable<Element>): void {
	for (const option of options) {
		linkOptionDescription(option, option);
	}
}
