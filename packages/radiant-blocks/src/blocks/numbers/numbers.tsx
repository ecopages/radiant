import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbAlign, RbIntroPartProps, RbIntroProps, RbPartProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbNumberData = {
	/** The figure, written the way it should read, such as `1,200`. */
	value: JsxRenderable;
	/** What it counts. */
	label: JsxRenderable;
};

/** The preset: the whole block from its props. */
export type RbNumbersPresetProps = Partial<RbIntroProps> & {
	/** In the order they appear. Without any, the block renders nothing. */
	numbers: RbNumberData[];
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbNumbersComposedProps = {
	/** `RbNumbersIntro` and `RbNumbersItems`, or anything else between them. */
	children: JsxRenderable;
	/** Side the parts line up on, those of `RbNumbersIntro` included. Default: `start`. */
	align?: RbAlign;
	numbers?: never;
	title?: never;
	titleAs?: never;
	eyebrow?: never;
	description?: never;
};

export type RbNumbersProps = RbRootProps & (RbNumbersPresetProps | RbNumbersComposedProps);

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
	children,
	numbers,
	title,
	titleAs,
	eyebrow,
	description,
	align = 'start',
	class: className,
	...props
}: RbNumbersProps) {
	if (!children && !numbers?.length) return null;
	return (
		<section {...props} class={cx('rb-numbers', align === 'center' && 'rb-numbers--center', className)}>
			<div class="rb-numbers__inner">
				{children ?? [
					<RbNumbersIntro
						title={title}
						titleAs={titleAs}
						eyebrow={eyebrow}
						description={description}
						align={align}
					/>,
					<RbNumbersItems>
						{numbers!.map(({ value, label }) => (
							<RbNumber>
								<RbNumberLabel>{label}</RbNumberLabel>
								<RbNumberValue>{value}</RbNumberValue>
							</RbNumber>
						))}
					</RbNumbersItems>,
				]}
			</div>
		</section>
	);
}

/** The heading over the figures, or nothing when it has no part of one. */
export function RbNumbersIntro(props: RbIntroPartProps) {
	return <Intro {...props} />;
}

/** The grid of figures. Holds `RbNumber` parts. */
export function RbNumbersItems({ class: className, ...props }: RbPartProps<HTMLDListElement>) {
	return <dl {...props} class={cx('rb-numbers__items', className)} />;
}

/** One figure: an `RbNumberLabel`, then an `RbNumberValue`. */
export function RbNumber({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-numbers__item', className)} />;
}

/** What the figure counts. */
export function RbNumberLabel({ class: className, ...props }: RbPartProps) {
	return <dt {...props} class={cx('rb-numbers__label', className)} />;
}

export function RbNumberValue({ class: className, ...props }: RbPartProps) {
	return <dd {...props} class={cx('rb-numbers__value', className)} />;
}
