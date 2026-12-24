import type { JsxElementProps, JsxRenderable } from '@ecopages/jsx';
import { cx } from '@/lib/cx';
import { RuiHeadline, type RuiHeadlineAs, type RuiHeadlineProps } from '../headline/headline';

export type RuiTimelineProps = JsxElementProps<HTMLOListElement> & {
	/** The newest event comes first. Tells a screen reader so; it does not change the order. */
	reversed?: boolean;
};

/**
 * Events in order of time, along a line.
 *
 * @cssclass rui-timeline - Ordered list.
 *
 * @cssprop --rui-timeline-marker-size - Diameter of the marker. Default: `0.75rem`; `2rem` for an item with its own marker.
 * @cssprop --rui-timeline-marker-color - Marker without content. Default: `--primary`.
 * @cssprop --rui-timeline-line-color - Line between the markers. Default: `--border`.
 * @cssprop --rui-timeline-gap - Space between two events. Default: `--space-6`.
 */
export function RuiTimeline({ children, class: className, ...props }: RuiTimelineProps) {
	return (
		<ol {...props} role="list" class={cx('rui-timeline', className)}>
			{children}
		</ol>
	);
}

export type RuiTimelineItemProps = JsxElementProps<HTMLLIElement> & {
	/** An icon or avatar in place of the dot. It is decorative: say what it means in the content too. */
	marker?: JsxRenderable;
};

/**
 * One event: a marker on the line, then its time, title and content.
 *
 * @cssclass rui-timeline__item - Event.
 * @cssclass rui-timeline__item--marker - Event with a marker of its own.
 * @cssclass rui-timeline__marker - Marker on the line.
 * @cssclass rui-timeline__body - Everything beside the line.
 */
export function RuiTimelineItem({ marker, children, class: className, ...props }: RuiTimelineItemProps) {
	return (
		<li {...props} class={cx('rui-timeline__item', marker ? 'rui-timeline__item--marker' : undefined, className)}>
			<span class="rui-timeline__marker" aria-hidden="true">
				{marker}
			</span>
			<div class="rui-timeline__body">{children}</div>
		</li>
	);
}

export type RuiTimelineTimeProps = Omit<JsxElementProps<HTMLTimeElement>, 'dateTime' | 'datetime'> & {
	/** The time in a form a machine reads, such as `2026-03-14`. */
	dateTime: string;
};

/**
 * When it happened. Stamps `<time>`.
 *
 * @cssclass rui-timeline__time - Time.
 */
export function RuiTimelineTime({ dateTime, children, class: className, ...props }: RuiTimelineTimeProps) {
	return (
		<time {...props} datetime={dateTime} class={cx('rui-timeline__time', className)}>
			{children}
		</time>
	);
}

export type RuiTimelineTitleProps<Tag extends RuiHeadlineAs = 'h3'> = Omit<RuiHeadlineProps<Tag>, 'size'>;

/**
 * What happened. Pick the level that follows the heading above the timeline with `as`. Default: `h3`.
 *
 * @cssclass rui-timeline__title - Event heading.
 */
export function RuiTimelineTitle<Tag extends RuiHeadlineAs = 'h3'>(props: RuiTimelineTitleProps<Tag>) {
	const { as = 'h3', class: className, children, ...host } = props as RuiTimelineTitleProps<RuiHeadlineAs>;

	return (
		<RuiHeadline as={as} size={false} class={cx('rui-timeline__title', className)} {...host}>
			{children}
		</RuiHeadline>
	);
}

/**
 * Details of the event.
 *
 * @cssclass rui-timeline__content - Details.
 */
export function RuiTimelineContent({ children, class: className, ...props }: JsxElementProps<HTMLDivElement>) {
	return (
		<div {...props} class={cx('rui-timeline__content', className)}>
			{children}
		</div>
	);
}
