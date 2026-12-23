import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbIntroProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';
import { Track, type RbTrackProps } from '../../lib/track';

export type RbGridSliderProps = RbRootProps &
	Partial<RbIntroProps> &
	RbTrackProps & {
		/** Anything, such as cards or pictures, in the order they appear. Without any, the block renders nothing. */
		items: JsxRenderable[];
	};

/**
 * A grid where the block is wide, and one row that the reader moves through sideways where it is narrow.
 *
 * @remarks
 * It changes at `40rem` of its own width, not of the window's. As a grid, nothing scrolls, so it has no buttons and the
 * region around the items takes no focus.
 *
 * @cssclass rb-grid-slider - Root (`<section>`).
 * @cssclass rb-grid-slider--center - Centered heading, text and buttons.
 * @cssclass rb-grid-slider__inner - Heading and items.
 * @cssclass rb-grid-slider__viewport - Track and its buttons.
 * @cssclass rb-grid-slider__buttons - Arrow buttons, hidden without the `arrows` script.
 * @cssclass rb-grid-slider__button - One arrow button.
 * @cssclass rb-grid-slider__track - Scrolling region (`role="region"`).
 * @cssclass rb-grid-slider__items - Row or grid of items.
 * @cssclass rb-grid-slider__item - One item.
 *
 * @cssprop --rb-grid-slider-column - Narrowest column of the grid, and width of an item in the row. Default: `16rem`.
 * @cssprop --rb-grid-slider-gap - Space between items. Default: `--space-5`.
 */
export function RbGridSlider({
	items,
	label,
	previousLabel,
	nextLabel,
	title,
	titleAs,
	eyebrow,
	description,
	align = 'start',
	class: className,
	...props
}: RbGridSliderProps) {
	if (items.length === 0) return null;
	return (
		<section {...props} class={cx('rb-grid-slider', align === 'center' && 'rb-grid-slider--center', className)}>
			<div class="rb-grid-slider__inner">
				<Intro title={title} titleAs={titleAs} eyebrow={eyebrow} description={description} align={align} />
				<Track
					block="grid-slider"
					items={items}
					label={label}
					previousLabel={previousLabel}
					nextLabel={nextLabel}
				/>
			</div>
		</section>
	);
}
