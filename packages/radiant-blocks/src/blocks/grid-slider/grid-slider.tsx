import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbAlign, RbIntroPartProps, RbIntroProps, RbPartProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';
import { Track, type RbTrackPartProps, type RbTrackProps } from '../../lib/track';

/** The preset: the whole block from its props. */
export type RbGridSliderPresetProps = Partial<RbIntroProps> &
	RbTrackProps & {
		/** Anything, such as cards or pictures, in the order they appear. Without any, the block renders nothing. */
		items: JsxRenderable[];
		children?: never;
	};

/** The composed form: the parts, written out. */
export type RbGridSliderComposedProps = {
	/** `RbGridSliderIntro` and `RbGridSliderTrack`, or anything else between them. */
	children: JsxRenderable;
	/** Side the parts line up on, those of `RbGridSliderIntro` included. Default: `start`. */
	align?: RbAlign;
	items?: never;
	label?: never;
	previousLabel?: never;
	nextLabel?: never;
	title?: never;
	titleAs?: never;
	eyebrow?: never;
	description?: never;
};

export type RbGridSliderProps = RbRootProps & (RbGridSliderPresetProps | RbGridSliderComposedProps);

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
	children,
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
	if (!children && !items?.length) return null;
	return (
		<section {...props} class={cx('rb-grid-slider', align === 'center' && 'rb-grid-slider--center', className)}>
			<div class="rb-grid-slider__inner">
				{children ?? [
					<RbGridSliderIntro
						title={title}
						titleAs={titleAs}
						eyebrow={eyebrow}
						description={description}
						align={align}
					/>,
					<RbGridSliderTrack label={label!} previousLabel={previousLabel} nextLabel={nextLabel}>
						{items!.map((item) => (
							<RbGridSliderItem>{item}</RbGridSliderItem>
						))}
					</RbGridSliderTrack>,
				]}
			</div>
		</section>
	);
}

/** The heading over the items, or nothing when it has no part of one. */
export function RbGridSliderIntro(props: RbIntroPartProps) {
	return <Intro {...props} />;
}

/** The scrolling region and its arrow buttons. Holds `RbGridSliderItem` parts. */
export function RbGridSliderTrack(props: RbTrackPartProps) {
	return <Track block="grid-slider" {...props} />;
}

export function RbGridSliderItem({ class: className, ...props }: RbPartProps<HTMLLIElement>) {
	return <li {...props} class={cx('rb-grid-slider__item', className)} />;
}
