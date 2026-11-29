import type { JsxCustomElementAttributes, JsxElementProps, JsxRenderable } from '@ecopages/jsx';
import { cx } from '@/lib/cx';
import { RuiCheckbox } from '../checkbox';
import { parseViewValue } from '@/lib/multi-value';
import {
	RuiCheckboxGroup as RuiCheckboxGroupElement,
	type RuiCheckboxGroupOrientation,
	type RuiCheckboxGroupProps,
} from './checkbox-group.script';

export type RuiCheckboxOption = {
	value: string;
	label: JsxRenderable;
	disabled?: boolean;
};

export type RuiCheckboxGroupControlProps = JsxElementProps<HTMLDivElement> & {
	orientation?: RuiCheckboxGroupOrientation;
};

/** Accessible surface that contains checkbox options. Stamps `[data-checkbox-group-root]`. */
export function RuiCheckboxGroupControl({
	children,
	class: className,
	orientation = 'vertical',
	...props
}: RuiCheckboxGroupControlProps) {
	return (
		<div
			{...props}
			data-checkbox-group-root
			data-orientation={orientation}
			class={cx('rui-checkbox-group', className)}
			role="group"
			data-rui-control
			data-rui-control-type="text"
		>
			{children}
		</div>
	);
}

/**
 * Checkbox group with an `options` convenience API; renders one `RuiCheckbox`
 * per option inside `<rui-checkbox-group>`.
 *
 * @remarks `RuiCheckboxGroupControl` stamps `[data-checkbox-group-root]`.
 * Each `RuiCheckbox` is a nested `rui-checkbox` host. With `options` the view writes the group's `name` on each
 * checkbox, since it renders them; composed checkboxes carry their own `name`.
 */
export function RuiCheckboxGroup({
	options,
	children,
	value,
	name,
	orientation = 'vertical',
	...props
}: JsxCustomElementAttributes<RuiCheckboxGroupElement, RuiCheckboxGroupProps & { options?: RuiCheckboxOption[] }>) {
	const selectedValues = parseViewValue(value);
	const selected = new Set(selectedValues);

	return (
		<RuiCheckboxGroupElement {...props} name={name} value={selectedValues} orientation={orientation}>
			{options == null ? (
				children
			) : (
				<RuiCheckboxGroupControl orientation={orientation}>
					{options.map((option) => (
						<RuiCheckbox
							name={name}
							value={option.value}
							disabled={option.disabled}
							checked={selected.has(option.value)}
						>
							{option.label}
						</RuiCheckbox>
					))}
				</RuiCheckboxGroupControl>
			)}
		</RuiCheckboxGroupElement>
	);
}
