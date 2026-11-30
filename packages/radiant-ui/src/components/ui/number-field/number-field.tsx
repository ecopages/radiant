import type { JsxCustomElementAttributes, JsxElementProps } from '@ecopages/jsx';
import { withDefaultAriaLabel } from '@/lib/aria';
import { cx } from '@/lib/cx';
import { RuiIconMinus } from '@/lib/icons/minus';
import { RuiIconPlus } from '@/lib/icons/plus';
import type { NativeButtonProps, NativeInputProps } from '@/lib/native-element-props';
import { RuiNumberField as RuiNumberFieldElement, type RuiNumberFieldProps } from './number-field.script';

export type RuiNumberFieldGroupProps = JsxElementProps<HTMLDivElement>;

/**
 * Input + stepper row. Stamps `[data-number-field-group]` (presentation only).
 *
 * @cssclass rui-number-field__group - Control-height bordered row wrapping input and steppers.
 */
export function RuiNumberFieldGroup({ children, class: className, ...props }: RuiNumberFieldGroupProps) {
	return (
		<div {...props} data-number-field-group class={cx('rui-number-field__group', className)}>
			{children}
		</div>
	);
}

export type RuiNumberFieldInputProps = NativeInputProps & {
	placeholder?: string;
};

/**
 * Native number input. Stamps `[data-number-field-input]`.
 *
 * @remarks The host owns `name`, `min`, `max`, `step`, `disabled` and `readonly`: set them on the host. The input owns
 * the value: pass `value` here, as `RuiNumberField` does for its default one. It is the server value, the input's
 * default and reset value, and its step base when there is no `min`.
 *
 * @cssclass rui-number-field__input - Borderless input inside the group.
 */
export function RuiNumberFieldInput({ class: className, ...props }: RuiNumberFieldInputProps) {
	return (
		<input
			{...props}
			type="number"
			data-number-field-input
			data-rui-control
			data-rui-control-type="number"
			class={cx('rui-number-field__input', className)}
		/>
	);
}

export type RuiNumberFieldSteppersProps = JsxElementProps<HTMLDivElement>;

/**
 * Groups increment and decrement steppers on the trailing edge of the field.
 *
 * @cssclass rui-number-field__steppers - Trailing stepper column with a border divider.
 */
export function RuiNumberFieldSteppers({ children, class: className, ...props }: RuiNumberFieldSteppersProps) {
	return (
		<div {...props} class={cx('rui-number-field__steppers', className)}>
			{children}
		</div>
	);
}

export type RuiNumberFieldStepperButtonProps = NativeButtonProps & {
	disabled?: boolean;
};

/**
 * Increment stepper button. Stamps `[data-number-field-action="increment"]`.
 *
 * @cssclass rui-number-field__stepper - Icon button cell in the steppers column.
 */
export function RuiNumberFieldIncrementButton({
	children,
	class: className,
	aria,
	disabled,
	...props
}: RuiNumberFieldStepperButtonProps) {
	return (
		<button
			{...props}
			aria={withDefaultAriaLabel(aria, 'Increment')}
			type="button"
			data-number-field-action="increment"
			class={cx('rui-number-field__stepper', className)}
			disabled={disabled}
			tabIndex={-1}
		>
			{children ?? <RuiIconPlus />}
		</button>
	);
}

/**
 * Decrement stepper button. Stamps `[data-number-field-action="decrement"]`.
 *
 * @cssclass rui-number-field__stepper - Icon button cell in the steppers column.
 */
export function RuiNumberFieldDecrementButton({
	children,
	class: className,
	aria,
	disabled,
	...props
}: RuiNumberFieldStepperButtonProps) {
	return (
		<button
			{...props}
			aria={withDefaultAriaLabel(aria, 'Decrement')}
			type="button"
			data-number-field-action="decrement"
			class={cx('rui-number-field__stepper', className)}
			disabled={disabled}
			tabIndex={-1}
		>
			{children ?? <RuiIconMinus />}
		</button>
	);
}

function NumberFieldDefaultGroup({ value }: { value?: number }) {
	return (
		<RuiNumberFieldGroup>
			<RuiNumberFieldInput value={value} />
		</RuiNumberFieldGroup>
	);
}

/**
 * `value` writes the default view's input, so it only goes without `children`: a composed input takes its own.
 */
export type RuiNumberFieldViewProps = JsxCustomElementAttributes<RuiNumberFieldElement, RuiNumberFieldProps> &
	({ children?: undefined; value?: number } | { value?: never });

/**
 * Number field on a native number input. When `children` is omitted, renders the default group with
 * `[data-number-field-input]` holding `value`; compose `RuiNumberFieldSteppers` beside it for stepper buttons. Composed
 * children write `value` on their own input.
 *
 * @remarks Once `rui-number-field` is defined, a field that holds stepper buttons hides the input's native spin
 * buttons, so it shows one set. Leave the stepper buttons out to keep the native ones.
 *
 * @cssclass rui-number-field - Root field wrapper (`data-ref="root"` is presentation only).
 */
export function RuiNumberField({ children, value, ...props }: RuiNumberFieldViewProps) {
	return (
		<RuiNumberFieldElement {...props}>
			<div class="rui-number-field" data-ref="root">
				{children ?? <NumberFieldDefaultGroup value={value} />}
			</div>
		</RuiNumberFieldElement>
	);
}
