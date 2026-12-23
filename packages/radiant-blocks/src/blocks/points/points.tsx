import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import { RuiHeadline } from '@ecopages/radiant-ui/headline';
import type { RbIntroProps, RbRootProps, RbTitleLevel } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbPoint = {
	title: JsxRenderable;
	text?: JsxRenderable;
	/** Icon. Say what it means in the title too. */
	media?: JsxRenderable;
};

export type RbPointsProps = RbRootProps &
	Partial<RbIntroProps> & {
		/** In the order they appear. Without any, the block renders nothing. */
		points: RbPoint[];
		/** `numbered` counts them, for steps in order. Default: `plain`. */
		arrangement?: 'plain' | 'numbered';
		/** Level of the point titles. Default: `h3`. */
		pointTitleAs?: RbTitleLevel;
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
	if (points.length === 0) return null;
	const numbered = arrangement === 'numbered';
	const items = points.map((point) => (
		<li class="rb-points__item">
			{point.media ? (
				<div class="rb-points__media" aria-hidden="true">
					{point.media}
				</div>
			) : null}
			<RuiHeadline as={pointTitleAs} size={false} class="rb-points__title">
				{point.title}
			</RuiHeadline>
			{point.text ? <p class="rb-points__text">{point.text}</p> : null}
		</li>
	));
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
				<Intro title={title} titleAs={titleAs} eyebrow={eyebrow} description={description} align={align} />
				{numbered ? (
					<ol class="rb-points__items" role="list">
						{items}
					</ol>
				) : (
					<ul class="rb-points__items" role="list">
						{items}
					</ul>
				)}
			</div>
		</section>
	);
}
