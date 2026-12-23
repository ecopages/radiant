import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbIntroProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbNumber = {
	/** The figure, written the way it should read, such as `1,200`. */
	value: JsxRenderable;
	/** What it counts. */
	label: JsxRenderable;
};

export type RbNumbersProps = RbRootProps &
	Partial<RbIntroProps> & {
		/** In the order they appear. Without any, the block renders nothing. */
		numbers: RbNumber[];
	};

/**
 * A few figures and what each one counts.
 *
 * @cssclass rb-numbers - Root (`<section>`).
 * @cssclass rb-numbers--center - Centered text.
 * @cssclass rb-numbers__inner - Heading and figures.
 * @cssclass rb-numbers__items - Grid of figures (`<dl>`).
 * @cssclass rb-numbers__item - Figure and what it counts.
 * @cssclass rb-numbers__value - Figure.
 * @cssclass rb-numbers__label - What it counts.
 *
 * @cssprop --rb-numbers-column - Narrowest figure. Default: `9rem`.
 * @cssprop --rb-numbers-size - Size of the figures. Default: grows with the block, from `2rem` to `3rem`.
 */
export function RbNumbers({
	numbers,
	title,
	titleAs,
	eyebrow,
	description,
	align = 'start',
	class: className,
	...props
}: RbNumbersProps) {
	if (numbers.length === 0) return null;
	return (
		<section {...props} class={cx('rb-numbers', align === 'center' && 'rb-numbers--center', className)}>
			<div class="rb-numbers__inner">
				<Intro title={title} titleAs={titleAs} eyebrow={eyebrow} description={description} align={align} />
				<dl class="rb-numbers__items">
					{numbers.map(({ value, label }) => (
						<div class="rb-numbers__item">
							<dt class="rb-numbers__label">{label}</dt>
							<dd class="rb-numbers__value">{value}</dd>
						</div>
					))}
				</dl>
			</div>
		</section>
	);
}
