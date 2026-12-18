import { uniqueId } from '@/lib/unique-id';
import { setDescribedById } from './described-by';

const ID_PREFIX = 'rui-required';
const DESCRIPTION_ATTR = 'data-rui-required-description';

const requiredByField = new WeakSet<Element>();

/** Records whether the `rui-field` around a group host marks it required. */
export function setRequiredByField(host: Element, required: boolean): void {
	if (required) {
		requiredByField.add(host);
	} else {
		requiredByField.delete(host);
	}
}

/**
 * Says in the description of a group or list that it is required, beside whatever already describes it.
 *
 * @param host - The group host: required while its field says so ({@link setRequiredByField}) or its own `required`
 * property does.
 * @param target - The `group` or `list` element inside it.
 *
 * @remarks WAI-ARIA 1.2 allows no `aria-required` on those roles. The text is a hidden element the host holds, listed in
 * `aria-describedby`, because `aria-description` is ignored while `aria-describedby` describes the element.
 */
export function syncRequiredDescription(host: Element, target: Element): void {
	const required = requiredByField.has(host) || Reflect.get(host, 'required') === true;
	let description = Array.from(host.children).find((child) => child.hasAttribute(DESCRIPTION_ATTR));

	if (!required) {
		description?.remove();
		setDescribedById(target, ID_PREFIX, undefined);
		return;
	}

	if (!description) {
		description = host.ownerDocument.createElement('span');
		description.setAttribute('id', uniqueId(ID_PREFIX));
		description.setAttribute(DESCRIPTION_ATTR, '');
		description.setAttribute('hidden', '');
		description.textContent = 'Required';
		host.appendChild(description);
	}
	setDescribedById(target, ID_PREFIX, description.getAttribute('id'));
}
