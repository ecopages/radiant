import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbAlign, RbIntroPartProps, RbIntroProps, RbPartProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';
import { Track, type RbTrackPartProps, type RbTrackProps } from '../../lib/track';

/** The preset: the whole block from its props. */
export type RbSliderPresetProps = Partial<RbIntroProps> &
	RbTrackProps & {
		/** Anything, such as cards or pictures, in the order they appear. Without any, the block renders nothing. */
		items: JsxRenderable[];
		children?: never;
	};

/** The composed form: the parts, written out. */
export type RbSliderComposedProps = {
	/** `RbSliderIntro` and `RbSliderTrack`, or anything else between them. */
	children: JsxRenderable;
	/** Side the parts line up on, those of `RbSliderIntro` included. Default: `start`. */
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

export type RbSliderProps = RbRootProps & (RbSliderPresetProps | RbSliderComposedProps);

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
}: RbSliderProps) {
	if (!children && !items?.length) return null;
	return (
		<section {...props} class={cx('rb-slider', align === 'center' && 'rb-slider--center', className)}>
			<div class="rb-slider__inner">
				{children ?? [
					<RbSliderIntro
						title={title}
						titleAs={titleAs}
						eyebrow={eyebrow}
						description={description}
						align={align}
					/>,
					<RbSliderTrack label={label!} previousLabel={previousLabel} nextLabel={nextLabel}>
						{items!.map((item) => (
							<RbSliderItem>{item}</RbSliderItem>
						))}
					</RbSliderTrack>,
				]}
			</div>
		</section>
	);
}

/** The heading over the items, or nothing when it has no part of one. */
export function RbSliderIntro(props: RbIntroPartProps) {
	return <Intro {...props} />;
}

/** The scrolling region and its arrow buttons. Holds `RbSliderItem` parts. */
export function RbSliderTrack(props: RbTrackPartProps) {
	return <Track block="slider" {...props} />;
}

export function RbSliderItem({ class: className, ...props }: RbPartProps<HTMLLIElement>) {
	return <li {...props} class={cx('rb-slider__item', className)} />;
}
