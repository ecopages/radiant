import type { JsxElementProps, JsxRenderable } from '@ecopages/jsx';
import { cx } from '@/lib/cx';
import { RuiIconChevronDown } from '@/lib/icons';

export type RuiDisclosureIconProps = JsxElementProps<HTMLSpanElement> & {
	variant?: 'chevron' | 'plus';
};

/**
 * Default disclosure indicator. Override via `RuiDisclosureTrigger` `icon` prop.
 *
 * @cssclass rui-disclosure__icon - Indicator wrapper (decorative, `aria-hidden`).
 * @cssclass rui-disclosure__icon--chevron - Rotates 180° when the disclosure is open.
 * @cssclass rui-disclosure__icon--plus - Toggles between `+` and `×`.
 */
export function RuiDisclosureIcon({
	variant = 'chevron',
	class: className,
	children,
	...props
}: RuiDisclosureIconProps) {
	return (
		<span
			{...props}
			class={cx('rui-disclosure__icon', `rui-disclosure__icon--${variant}`, className)}
			data-disclosure-icon
			aria-hidden="true"
		>
			{children ?? (variant === 'chevron' ? <RuiIconChevronDown /> : null)}
		</span>
	);
}

export type DisclosureHeadProps = {
	/** Indicator beside the label. Default: a chevron. `null` draws none. */
	icon?: JsxRenderable | null;
	/** Side of the label the indicator is on. Default: `start`. */
	iconPosition?: 'start' | 'end';
};

/** Classes of what opens a disclosure, whether a button or a `<summary>`. */
export function disclosureTriggerClass(
	iconPosition: DisclosureHeadProps['iconPosition'],
	className: string | undefined,
): string {
	return cx('rui-disclosure__trigger', iconPosition === 'end' && 'rui-disclosure__trigger--icon-end', className);
}

/** The label of what opens a disclosure, with its indicator. */
export function disclosureTriggerContent(
	label: JsxRenderable,
	{ icon, iconPosition = 'start' }: DisclosureHeadProps,
): JsxRenderable {
	const indicator = icon === null ? null : (icon ?? <RuiDisclosureIcon />);
	return (
		<>
			{iconPosition === 'start' ? indicator : null}
			<span class="rui-disclosure__label">{label}</span>
			{iconPosition === 'end' ? indicator : null}
		</>
	);
}
