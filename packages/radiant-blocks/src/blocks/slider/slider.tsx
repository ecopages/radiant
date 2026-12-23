import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbIntroProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';
import { Track, type RbTrackProps } from '../../lib/track';

export type RbSliderProps = RbRootProps &
	Partial<RbIntroProps> &
	RbTrackProps & {
		/** Anything, such as cards or pictures, in the order they appear. Without any, the block renders nothing. */
		items: JsxRenderable[];
	};

/**
 * Items of your own in one row that the reader moves through sideways.
 *
 * @remarks
 * The browser does the scrolling and the snapping, so it works without a script. Part of the next item shows while
 * there is one, and the edge that hides something fades where the browser can follow the scroll position.
 *
 * @cssclass rb-slider - Root (`<section>`).
 * @cssclass rb-slider--center - Centered heading, text and buttons.
 * @cssclass rb-slider__inner - Heading and track.
 * @cssclass rb-slider__viewport - Track and its buttons.
 * @cssclass rb-slider__buttons - Arrow buttons, hidden without the `arrows` script.
 * @cssclass rb-slider__button - One arrow button.
 * @cssclass rb-slider__track - Scrolling region (`role="region"`).
 * @cssclass rb-slider__items - Row of items.
 * @cssclass rb-slider__item - One item, which the track snaps to.
 *
 * @cssprop --rb-slider-column - Width of an item, at most most of the track. Default: `18rem`.
 * @cssprop --rb-slider-gap - Space between items. Default: `--space-5`.
 */
export function RbSlider({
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
}: RbSliderProps) {
	if (items.length === 0) return null;
	return (
		<section {...props} class={cx('rb-slider', align === 'center' && 'rb-slider--center', className)}>
			<div class="rb-slider__inner">
				<Intro title={title} titleAs={titleAs} eyebrow={eyebrow} description={description} align={align} />
				<Track block="slider" items={items} label={label} previousLabel={previousLabel} nextLabel={nextLabel} />
			</div>
		</section>
	);
}
