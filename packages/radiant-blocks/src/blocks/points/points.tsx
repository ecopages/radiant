import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import { RuiHeadline } from '@ecopages/radiant-ui/headline';
import type { RbAlign, RbIntroProps, RbPartProps, RbRootProps, RbTitleLevel } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbPointData = {
	title: JsxRenderable;
	text?: JsxRenderable;
	/** Icon. Say what it means in the title too. */
	media?: JsxRenderable;
};

/** The preset: the whole block from its props. */
export type RbPointsPresetProps = Partial<RbIntroProps> & {
	/** In the order they appear. Without any, the block renders nothing. */
	points: RbPointData[];
	/** Level of the point titles. Default: `h3`. */
	pointTitleAs?: RbTitleLevel;
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbPointsComposedProps = {
	/** `RbPointsIntro` and `RbPointsItems`, or anything else between them. */
	children: JsxRenderable;
	/** Side the parts line up on. `RbPointsIntro` takes its own. Default: `start`. */
	align?: RbAlign;
	points?: never;
	pointTitleAs?: never;
	title?: never;
	titleAs?: never;
	eyebrow?: never;
	description?: never;
};

export type RbPointsProps = RbRootProps &
	(RbPointsPresetProps | RbPointsComposedProps) & {
		/** `numbered` counts them, for steps in order. Set `numbered` on `RbPointsItems` too. Default: `plain`. */
		arrangement?: 'plain' | 'numbered';
	};

/**
 * Short points with a title and a sentence: reasons, features, or the steps of how something works.
 *
 * @cssclass rb-points - Root (`<section>`).
 * @cssclass rb-points--numbered - Counts the points.
 * @cssclass rb-points--center - Centered text.
 * @cssclass rb-points__inner - Heading and points.
 * @cssclass rb-points__items - Grid of points.
 * @cssclass rb-points__item - Point.
 * @cssclass rb-points__media - Icon.
 * @cssclass rb-points__title - Title of a point.
 * @cssclass rb-points__text - Sentence.
 *
 * @cssprop --rb-points-column - Narrowest point. Default: `15rem`.
 * @cssprop --rb-points-gap - Space between points. Default: `--space-8`.
 */
export function RbPoints({
	children,
	points,
	arrangement = 'plain',
	pointTitleAs = 'h3',
	title,
	titleAs,
	eyebrow,
	description,
	align = 'start',
	class: className,
	...props
}: RbPointsProps) {
	if (!children && !points?.length) return null;
	const numbered = arrangement === 'numbered';
	return (
		<section
			{...props}
			class={cx(
				'rb-points',
				numbered && 'rb-points--numbered',
				align === 'center' && 'rb-points--center',
				className,
			)}
		>
			<div class="rb-points__inner">
				{children ?? [
					<RbPointsIntro
						title={title}
						titleAs={titleAs}
						eyebrow={eyebrow}
						description={description}
						align={align}
					/>,
					<RbPointsItems numbered={numbered}>
						{points!.map((point) => (
							<RbPoint>
								{point.media ? <RbPointMedia>{point.media}</RbPointMedia> : null}
								<RbPointTitle as={pointTitleAs}>{point.title}</RbPointTitle>
								{point.text ? <RbPointText>{point.text}</RbPointText> : null}
							</RbPoint>
						))}
					</RbPointsItems>,
				]}
			</div>
		</section>
	);
}

/** The heading over the points, or nothing when it has no part of one. */
export function RbPointsIntro(props: Partial<RbIntroProps>) {
	return <Intro {...props} />;
}

/** The grid of points, an ordered list when `numbered`. Holds `RbPoint` parts. */
export function RbPointsItems({
	numbered,
	class: className,
	children,
}: {
	numbered?: boolean;
	class?: string;
	children: JsxRenderable;
}) {
	return numbered ? (
		<ol class={cx('rb-points__items', className)} role="list">
			{children}
		</ol>
	) : (
		<ul class={cx('rb-points__items', className)} role="list">
			{children}
		</ul>
	);
}

export function RbPoint({ class: className, ...props }: RbPartProps<HTMLLIElement>) {
	return <li {...props} class={cx('rb-points__item', className)} />;
}

/** An icon, hidden from screen readers. */
export function RbPointMedia({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-points__media', className)} aria-hidden="true" />;
}

export function RbPointTitle({ as = 'h3', children }: { as?: RbTitleLevel; children: JsxRenderable }) {
	return (
		<RuiHeadline as={as} size={false} class="rb-points__title">
			{children}
		</RuiHeadline>
	);
}

export function RbPointText({ class: className, ...props }: RbPartProps<HTMLParagraphElement>) {
	return <p {...props} class={cx('rb-points__text', className)} />;
}
