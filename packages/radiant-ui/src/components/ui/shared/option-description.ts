import { needsUniqueId, uniqueId, uniqueIdPattern } from '@/lib/unique-id';
import { replaceDescribedByIds } from './described-by';

/** Marks the element that holds an option's description. */
export const OPTION_DESCRIPTION_SELECTOR = '[data-option-description]';

const ID_PREFIX = 'rui-option-description';
/** The id this module gives a description: its {@link uniqueId}, so an authored id that only shares the prefix is kept. */
const GENERATED_ID = uniqueIdPattern(ID_PREFIX);

/** Records on a control the authored description id listed for it, which its shape does not tell apart. */
const LINKED_ID_ATTR = 'data-rui-option-description';

/**
 * Lists the description of an option in the `aria-describedby` of its control, and drops the ids it wrote for a
 * description that is gone.
 *
 * @param control - The native radio or checkbox input, or the `[role="option"]` element.
 * @param option - The element that holds the description: the input's `<label>`, or the option itself.
 *
 * @remarks The hosts write the id and the link, not the views: a client render of a view would replace the ids the
 * server wrote. An id already in the markup is kept, as is every other id the attribute lists. An authored id listed
 * here is recorded in the markup, so it is dropped with its description, also after server rendering.
 */
export function linkOptionDescription(control: Element, option: Element | null): void {
	const description = option?.querySelector(OPTION_DESCRIPTION_SELECTOR);
	if (description && needsUniqueId(description)) {
		description.setAttribute('id', uniqueId(ID_PREFIX));
	}

	const id = description?.getAttribute('id');
	const linked = control.getAttribute(LINKED_ID_ATTR);
	const listed = control.getAttribute('aria-describedby')?.split(' ') ?? [];
	replaceDescribedByIds(
		control,
		(other) => GENERATED_ID.test(other) || (other === linked && other !== id),
		id ? [id] : [],
	);

	if (id && !GENERATED_ID.test(id) && (linked === id || !listed.includes(id))) {
		control.setAttribute(LINKED_ID_ATTR, id);
	} else {
		control.removeAttribute(LINKED_ID_ATTR);
	}
}

/** Links the description of each `[role="option"]`, which is both the control and the holder of its description. */
export function linkListboxOptionDescriptions(options: Iterable<Element>): void {
	for (const option of options) {
		linkOptionDescription(option, option);
	}
}
