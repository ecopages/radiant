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
	/** A second line of explanation, read as the checkbox's description and kept out of its name. */
	description?: string;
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
 * The group host supplies the submission name to every checkbox.
 *
 * @cssclass rui-checkbox__description - Second line of an option that has a `description`.
 */
export function RuiCheckboxGroup({
	options,
	children,
	value,
	orientation = 'vertical',
	...props
}: JsxCustomElementAttributes<RuiCheckboxGroupElement, RuiCheckboxGroupProps & { options?: RuiCheckboxOption[] }>) {
	const selectedValues = parseViewValue(value);
	const selected = new Set(selectedValues);

	return (
		<RuiCheckboxGroupElement {...props} value={selectedValues} orientation={orientation}>
			{options == null ? (
				children
			) : (
				<RuiCheckboxGroupControl orientation={orientation}>
					{options.map((option) => (
						<RuiCheckbox
							value={option.value}
							disabled={option.disabled}
							checked={selected.has(option.value)}
						>
							{option.label}
							{option.description ? (
								<span class="rui-checkbox__description" data-option-description aria-hidden="true">
									{option.description}
								</span>
							) : null}
						</RuiCheckbox>
					))}
				</RuiCheckboxGroupControl>
			)}
		</RuiCheckboxGroupElement>
	);
}
