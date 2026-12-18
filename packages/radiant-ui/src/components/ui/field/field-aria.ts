import type { BindToTarget } from '@ecopages/radiant';
import { RUI_FIELD_MANAGED_ATTR, supportsAriaFieldState } from '@/lib/form/control-protocol';
import type { FieldContextValue } from './field-context';

/** The ARIA attributes a field publishes for a custom control's target. */
export type FieldAria = {
	[RUI_FIELD_MANAGED_ATTR]?: '';
	id?: string;
	'aria-labelledby'?: string;
	'aria-describedby'?: string;
	'aria-invalid'?: 'true' | 'false';
	'aria-required'?: 'true';
};

/**
 * The ARIA attributes a field publishes for a custom control's target, as an attribute map.
 *
 * For a host that owns a `render()` tree: read the `fieldContext` value in a `@contextSelector` field and
 * spread this on the target, so Radiant repaints it whenever the target renders or the field changes.
 * `id` is the one the field's label `htmlFor` points at, so clicking the label focuses the target. An attribute the
 * field has no value for is absent from the map.
 *
 * @remarks Returns an empty map until the field has published its first state.
 *
 * The map also carries `data-rui-field-managed`, which marks the target as painted by the field so a Radiant UI
 * control nested in the host never relabels it (see the Field docs).
 *
 * An `aria-describedby` the target already has is kept: the field publishes its ids ahead of its own. It reads them
 * from the rendered target, so ids written on a target that first renders after the field published are replaced.
 * The spread then replaces the attribute: an `aria-describedby={hint}` written before it is merged away before it
 * reaches the DOM, so a hint id that changes later is never seen. Keep the hint's id and change its text, or make the
 * hint the field's `[data-rui-field-description]`.
 *
 * Pass the target's `role` when it has one. A `group` or `list` target supports neither `aria-invalid` nor
 * `aria-required` (WAI-ARIA 1.2), so the map then has neither, as `rui-field` writes none on such a target. Render
 * them from `field.invalid` and `field.required` on each control the group holds instead, as `rui-date-input`
 * does on its segments; do not spread this map on them, which would repeat the target's `id` and rename each one.
 * The role is an argument because neither a spread map nor a `@bindTo` map sees the element it lands on.
 */
export function fieldAria(field: FieldContextValue | undefined, role?: string): FieldAria {
	if (!field?.controlId) {
		return {};
	}
	return {
		[RUI_FIELD_MANAGED_ATTR]: '',
		id: field.controlId,
		...(field.labelId ? { 'aria-labelledby': field.labelId } : {}),
		...(field.describedBy ? { 'aria-describedby': field.describedBy } : {}),
		...(supportsAriaFieldState(role) ? { 'aria-invalid': field.invalid ? 'true' : 'false' } : {}),
		...(supportsAriaFieldState(role) && field.required ? { 'aria-required': 'true' as const } : {}),
	};
}

/**
 * `selector` narrowed to the elements the field marked, one list member at a time, since the server DOM parses no
 * `:is()`. A comma inside quotes or parentheses separates no members.
 */
function markedOnly(selector: string): string {
	const members = [''];
	let depth = 0;
	for (const [token] of selector.matchAll(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\\.|[^]/g)) {
		if (token === '(') depth++;
		if (token === ')') depth--;
		if (token === ',' && depth === 0) members.push('');
		else members[members.length - 1] += token;
	}
	return members.map((member) => `${member.trim()}[${RUI_FIELD_MANAGED_ATTR}]`).join(', ');
}

/**
 * `@bindTo` targets that copy {@link fieldAria} onto the element matching `selector`.
 *
 * For a host that keeps authored DOM (no `render()`): decorate the `@state` field that holds the
 * `fieldContext` value with `@bindTo(fieldAriaBindings('input'))`. An attribute without a value is removed.
 *
 * @remarks Binds `data-rui-field-managed` too, like {@link fieldAria}, and binds it first: the other attributes are
 * written only onto a marked target, so nothing authored is removed before the field publishes. `role` is the role of
 * the elements `selector`
 * matches, as in {@link fieldAria}: for `group` or `list` neither `aria-invalid` nor `aria-required` is bound. `@bindTo` writes the first element
 * a selector matches, so mark each control such a group holds with a binding of its own (`attr: 'aria-invalid'`,
 * `map: (field) => (field?.invalid ? 'true' : undefined)`), or render them and mark them as {@link fieldAria} says.
 */
export function fieldAriaBindings(selector: string, role?: string): BindToTarget<FieldContextValue | undefined>[] {
	const attributes = [
		RUI_FIELD_MANAGED_ATTR,
		'id',
		'aria-labelledby',
		'aria-describedby',
		'aria-invalid',
		'aria-required',
	] as const;
	const marked = markedOnly(selector);
	return attributes.map((attr) => ({
		selector: attr === RUI_FIELD_MANAGED_ATTR ? selector : marked,
		attr,
		map: (field) => fieldAria(field, role)[attr],
	}));
}
