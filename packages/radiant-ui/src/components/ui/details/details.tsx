import type { JsxElementProps } from '@ecopages/jsx';
import { cx } from '@/lib/cx';
import {
	disclosureTriggerClass,
	disclosureTriggerContent,
	RuiDisclosureIcon,
	type DisclosureHeadProps,
} from '../disclosure/disclosure-parts';

export type RuiDetailsProps = JsxElementProps<HTMLDetailsElement> & {
	/** Starts open. The browser owns it from then on. */
	open?: boolean;
	/** Disclosures that share a name are exclusive: opening one closes the others. */
	name?: string;
};

/**
 * A disclosure the browser runs: a `<details>` that looks like `RuiDisclosure` and needs no script.
 *
 * @remarks
 * It works in server HTML as it is, and find in page opens the one that holds a match. Use `RuiDisclosure` for a
 * panel that animates, a toggle event, or a group with arrow-key movement.
 *
 * @cssclass rui-disclosure - Shared with `RuiDisclosure`.
 * @cssclass rui-disclosure--native - Root (`<details>`).
 */
export function RuiDetails({ class: className, ...props }: RuiDetailsProps) {
	return <details {...props} class={cx('rui-disclosure', 'rui-disclosure--native', className)} />;
}

export type RuiDetailsSummaryProps = JsxElementProps<HTMLElement> & DisclosureHeadProps;

/**
 * The part that opens and closes, as a `<summary>`. The first child of `RuiDetails`.
 *
 * @cssclass rui-disclosure__trigger - The summary.
 * @cssclass rui-disclosure__trigger--icon-end - Layout when `iconPosition="end"`.
 * @cssclass rui-disclosure__label - Summary text.
 */
export function RuiDetailsSummary({
	children,
	class: className,
	icon = <RuiDisclosureIcon />,
	iconPosition,
	...props
}: RuiDetailsSummaryProps) {
	return (
		<summary {...props} class={disclosureTriggerClass(iconPosition, className)}>
			{disclosureTriggerContent(children, { icon, iconPosition })}
		</summary>
	);
}

/**
 * What the summary reveals.
 *
 * @cssclass rui-disclosure__panel - Panel content region.
 * @cssclass rui-disclosure__panel-inner - Panel padding, on the same element.
 */
export function RuiDetailsPanel({ class: className, ...props }: JsxElementProps<HTMLDivElement>) {
	return <div {...props} class={cx('rui-disclosure__panel', 'rui-disclosure__panel-inner', className)} />;
}
