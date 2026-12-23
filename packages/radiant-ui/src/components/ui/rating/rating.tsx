import type { JsxElementProps } from '@ecopages/jsx';
import { cx } from '@/lib/cx';

export type RuiRatingSize = 'sm' | 'md' | 'lg';

export type RuiRatingProps = Omit<JsxElementProps<HTMLSpanElement>, 'children'> & {
	/** The rating, shown to the nearest half star. */
	value: number;
	/** Number of stars. Default: `5`. */
	max?: number;
	/** What a screen reader says. Default: `<value> out of <max>`. */
	label?: string;
	size?: RuiRatingSize;
};

/**
 * A rating to read, in stars. Use `RuiRatingInput` to ask for one.
 *
 * @remarks It is one image with a text alternative, and has no custom element and no script.
 *
 * @cssclass rui-rating - Root (`role="img"`).
 * @cssclass rui-rating--sm - Small.
 * @cssclass rui-rating--md - Default size.
 * @cssclass rui-rating--lg - Large.
 * @cssclass rui-rating__stars - The row of stars.
 *
 * @cssprop --rui-rating-size - Side of one star. Default: `1.25rem`.
 * @cssprop --rui-rating-color - Filled stars. Default: `--primary`.
 * @cssprop --rui-rating-empty-color - The rest. Default: a 20% tint of `--on-background`.
 */
export function RuiRating({
	value,
	max = 5,
	label = `${value} out of ${max}`,
	size = 'md',
	class: className,
	...props
}: RuiRatingProps) {
	const shown = Math.min(max, Math.max(0, Math.round(value * 2) / 2));

	return (
		<span {...props} role="img" aria-label={label} class={cx('rui-rating', `rui-rating--${size}`, className)}>
			<span
				class="rui-rating__stars"
				style={{ '--rui-rating-max': `${max}`, '--rui-rating-value': `${shown}` }}
			/>
		</span>
	);
}
