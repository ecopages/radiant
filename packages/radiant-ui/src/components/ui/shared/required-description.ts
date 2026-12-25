import { needsUniqueId, uniqueId, uniqueIdPattern } from '@/lib/unique-id';
import { replaceDescribedByIds } from './described-by';

const ID_PREFIX = 'rui-required';
/** The id of a `Required` text: its {@link uniqueId}, so an authored id that only shares the prefix is kept. */
const REQUIRED_ID = uniqueIdPattern(ID_PREFIX);
const DESCRIPTION_ATTR = 'data-rui-required-description';

/** What the `rui-field` around a group host says of it. */
const fieldStates = new WeakMap<Element, { required: boolean; text: string }>();

/** Records whether the `rui-field` around a group host marks it required, and with which text it says so. */
export function setRequiredByField(host: Element, required: boolean, text: string): void {
	fieldStates.set(host, { required, text });
}

/** Whether `id` is that of a `Required` text one of these helpers wrote. */
export function isRequiredDescriptionId(id: string): boolean {
	return REQUIRED_ID.test(id);
}

function findRequiredDescription(holder: Element): Element | undefined {
	return Array.from(holder.children).find((child) => child.hasAttribute(DESCRIPTION_ATTR));
}

/** The id of the `Required` text `holder` holds, a server-rendered one included. */
export function getRequiredDescriptionId(holder: Element): string | undefined {
	return findRequiredDescription(holder)?.getAttribute('id') ?? undefined;
}

/** The id of the `Required` text an element from `target` up to `host`, such as a wrapped tag group, holds. */
export function findRequiredDescriptionId(target: Element, host: Element): string | undefined {
	for (let holder: Element | null = target; holder && holder !== host; holder = holder.parentElement) {
		const id = getRequiredDescriptionId(holder);
		if (id) return id;
	}
	return undefined;
}

/** Adds the hidden `Required` text `holder` holds, or removes it, and returns its id while there is one. */
export function holdRequiredDescription(holder: Element, required: boolean, text = 'Required'): string | undefined {
	let description = findRequiredDescription(holder);

	if (!required) {
		description?.remove();
		return undefined;
	}

	if (!description) {
		description = holder.ownerDocument.createElement('span');
		description.setAttribute('id', uniqueId(ID_PREFIX));
		description.setAttribute(DESCRIPTION_ATTR, '');
		description.setAttribute('hidden', '');
		holder.appendChild(description);
	} else if (needsUniqueId(description)) {
		description.setAttribute('id', uniqueId(ID_PREFIX));
	}
	if (description.textContent !== text) {
		description.textContent = text;
	}
	return description.getAttribute('id')!;
}

/**
 * Says in the description of a group or list that it is required, beside whatever already describes it.
 *
 * @param host - The group host: required while its field says so ({@link setRequiredByField}) or its own `required`
 * property does.
 * @param target - The `group` or `list` element inside it.
 *
 * @remarks WAI-ARIA 1.2 allows no `aria-required` on those roles. The text is a hidden element the host holds, listed in
 * `aria-describedby`, because `aria-description` is ignored while `aria-describedby` describes the element. A `Required`
 * text another element put in that list, such as a field around a wrapper of the host, says it already: the host then
 * holds its own without listing it, so that element can list it when it stops saying its own.
 */
export function syncRequiredDescription(host: Element, target: Element): void {
	const field = fieldStates.get(host);
	const own = getRequiredDescriptionId(host);
	const listed = target.getAttribute('aria-describedby')?.split(' ') ?? [];
	const saidElsewhere = listed.some((id) => isRequiredDescriptionId(id) && id !== own);
	const required = field?.required || Reflect.get(host, 'required') === true;
	const id = holdRequiredDescription(host, required, field?.text);
	replaceDescribedByIds(target, (other) => other === own || other === id, id && !saidElsewhere ? [id] : []);
}
