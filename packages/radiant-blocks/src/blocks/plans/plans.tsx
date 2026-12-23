import type { JsxRenderable } from '@ecopages/jsx';
import { RuiCard, RuiCardContent, RuiCardFooter, RuiCardHeader } from '@ecopages/radiant-ui/card';
import { cx } from '@ecopages/radiant-ui/cx';
import { RuiHeadline } from '@ecopages/radiant-ui/headline';
import { RuiIconCheck } from '@ecopages/radiant-ui/icons';
import type { RbIntroProps, RbRootProps, RbTitleLevel } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbPlan = {
	name: JsxRenderable;
	/** The price, written the way it should read. */
	price: JsxRenderable;
	/** What the price is for, such as "a month, per studio". */
	per?: JsxRenderable;
	text?: JsxRenderable;
	/** What it includes. */
	includes?: JsxRenderable[];
	/** Link or button. Name the plan in it, as in "Start with Studio". */
	action?: JsxRenderable;
	/** Why to choose this one, such as "Most studios". Makes the plan stand out. */
	badge?: JsxRenderable;
};

export type RbPlansProps = RbRootProps &
	Partial<RbIntroProps> & {
		/** In the order they appear. Without any, the block renders nothing. */
		plans: RbPlan[];
		/** Level of the plan names. Default: `h3`. */
		nameAs?: RbTitleLevel;
		/** A line under the plans, such as whether tax is included. */
		note?: JsxRenderable;
	};

/**
 * One price told plainly, or a few side by side.
 *
 * @cssclass rb-plans - Root (`<section>`).
 * @cssclass rb-plans--center - Centered heading and note, and plans in the middle.
 * @cssclass rb-plans__inner - Heading, plans and note.
 * @cssclass rb-plans__items - Row of plans, which wraps.
 * @cssclass rb-plans__item - Plan.
 * @cssclass rb-plans__item--featured - Plan with a badge.
 * @cssclass rb-plans__name - Name.
 * @cssclass rb-plans__badge - Why to choose it.
 * @cssclass rb-plans__price - Price.
 * @cssclass rb-plans__amount - Amount.
 * @cssclass rb-plans__text - Sentence.
 * @cssclass rb-plans__includes - What it includes.
 * @cssclass rb-plans__note - Line under the plans.
 *
 * @cssprop --rb-plans-column - Narrowest plan. Default: `15rem`.
 * @cssprop --rb-plans-column-max - Widest plan. Default: `24rem`.
 */
export function RbPlans({
	plans,
	nameAs = 'h3',
	note,
	title,
	titleAs,
	eyebrow,
	description,
	align = 'start',
	class: className,
	...props
}: RbPlansProps) {
	if (plans.length === 0) return null;
	return (
		<section {...props} class={cx('rb-plans', align === 'center' && 'rb-plans--center', className)}>
			<div class="rb-plans__inner">
				<Intro title={title} titleAs={titleAs} eyebrow={eyebrow} description={description} align={align} />
				<ul class="rb-plans__items" role="list">
					{plans.map((plan) => (
						<Plan {...plan} nameAs={nameAs} />
					))}
				</ul>
				{note ? <p class="rb-plans__note">{note}</p> : null}
			</div>
		</section>
	);
}

function Plan({ name, nameAs, price, per, text, includes = [], action, badge }: RbPlan & { nameAs: RbTitleLevel }) {
	return (
		<RuiCard as="li" class={cx('rb-plans__item', badge ? 'rb-plans__item--featured' : undefined)}>
			<RuiCardHeader>
				<RuiHeadline as={nameAs} size={false} class="rb-plans__name">
					{name}
				</RuiHeadline>
				{badge ? <p class="rb-plans__badge">{badge}</p> : null}
				<p class="rb-plans__price">
					<span class="rb-plans__amount">{price}</span> {per}
				</p>
				{text ? <p class="rb-plans__text">{text}</p> : null}
			</RuiCardHeader>
			{includes.length > 0 ? (
				<RuiCardContent>
					<ul class="rb-plans__includes" role="list">
						{includes.map((entry) => (
							<li>
								<RuiIconCheck />
								<span>{entry}</span>
							</li>
						))}
					</ul>
				</RuiCardContent>
			) : null}
			{action ? <RuiCardFooter>{action}</RuiCardFooter> : null}
		</RuiCard>
	);
}
