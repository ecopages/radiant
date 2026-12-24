import type { JsxElementProps } from '@ecopages/jsx';
import { cx } from '@/lib/cx';

export type RuiScrollAreaOrientation = 'vertical' | 'horizontal' | 'both';

export type RuiScrollAreaProps = JsxElementProps<HTMLDivElement> & {
	/** What is in the area; its accessible name, read when focus reaches it. */
	label: string;
	/** Directions it scrolls in. Default: `vertical`. */
	orientation?: RuiScrollAreaOrientation;
};

/**
 * A region that scrolls on its own, with edges that fade while there is more to see.
 *
 * @remarks
 * The browser scrolls it and draws the scrollbar. It takes focus, so the arrow, Page and Home keys scroll it. The fade
 * follows the scroll position in CSS (`animation-timeline`), and a browser without that shows no fade.
 *
 * Give it a limited size: a `max-height` for a vertical area, a width narrower than its content for a horizontal one.
 *
 * @cssclass rui-scroll-area - Scrolling region (`role="region"`).
 * @cssclass rui-scroll-area--vertical - Scrolls up and down.
 * @cssclass rui-scroll-area--horizontal - Scrolls sideways.
 * @cssclass rui-scroll-area--both - Scrolls in both directions.
 *
 * @cssprop --rui-scroll-area-fade - Length of the faded edge. Default: `2rem`; `0px` turns it off.
 */
export function RuiScrollArea({
	label,
	orientation = 'vertical',
	children,
	class: className,
	...props
}: RuiScrollAreaProps) {
	return (
		<div
			tabindex={0}
			{...props}
			role="region"
			aria-label={label}
			class={cx('rui-scroll-area', `rui-scroll-area--${orientation}`, className)}
		>
			{children}
		</div>
	);
}
