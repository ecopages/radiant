import type { JsxCustomElementAttributes, JsxElementProps } from '@ecopages/jsx';
import { cx } from '@/lib/cx';
import { RuiToggleGroup as RuiToggleGroupElement, type RuiToggleGroupProps } from './toggle-group.script';

export type RuiToggleGroupSize = 'sm' | 'md';

export type RuiToggleGroupViewProps = JsxCustomElementAttributes<
	RuiToggleGroupElement,
	RuiToggleGroupProps & {
		/** Default: `md`. */
		size?: RuiToggleGroupSize;
	}
>;

/**
 * A row of buttons that stay pressed: text styles, a view switch, filters.
 *
 * @cssclass rui-toggle-group - Row (`role="group"`).
 * @cssclass rui-toggle-group--sm - Small.
 * @cssclass rui-toggle-group--md - Default size.
 *
 * @cssprop --rui-toggle-group-surface - Background of the row. Default: `--surface-container-low`.
 * @cssprop --rui-toggle-group-pressed - Background of a pressed button. Default: `--primary-container`.
 * @cssprop --rui-toggle-group-on-pressed - Text of a pressed button. Default: `--on-primary-container`.
 */
export function RuiToggleGroup({ size = 'md', children, class: className, ...props }: RuiToggleGroupViewProps) {
	return (
		<RuiToggleGroupElement {...props}>
			<div data-ref="root" role="group" class={cx('rui-toggle-group', `rui-toggle-group--${size}`, className)}>
				{children}
			</div>
		</RuiToggleGroupElement>
	);
}

export type RuiToggleGroupItemProps = Omit<JsxElementProps<HTMLButtonElement>, 'value' | 'type'> & {
	/** What the group's `value` holds while this button is pressed. */
	value: string;
	disabled?: boolean;
};

/**
 * One button of the group. Give a button that shows only an icon an `aria-label`.
 *
 * @cssclass rui-toggle-group__item - Button; `aria-pressed="true"` while pressed.
 */
export function RuiToggleGroupItem({ value, disabled, children, class: className, ...props }: RuiToggleGroupItemProps) {
	return (
		<button
			{...props}
			type="button"
			class={cx('rui-toggle-group__item', className)}
			data-value={value}
			data-disabled={disabled ? '' : undefined}
		>
			{children}
		</button>
	);
}
