import type { JsxRenderable } from '@ecopages/jsx';
import { RuiBadge } from '@ecopages/radiant-ui/badge';
import { RuiCard, RuiCardContent, RuiCardFooter, RuiCardHeader } from '@ecopages/radiant-ui/card';
import { cx } from '@ecopages/radiant-ui/cx';
import { RuiHeadline } from '@ecopages/radiant-ui/headline';
import { RuiIconCheck } from '@ecopages/radiant-ui/icons';
import type {
	RbAlign,
	RbIntroPartProps,
	RbIntroProps,
	RbPartProps,
	RbRootProps,
	RbTitleLevel,
} from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbPlanData = {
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

/** The preset: the whole block from its props. */
export type RbPlansPresetProps = Partial<RbIntroProps> & {
	/** In the order they appear. Without any, the block renders nothing. */
	plans: RbPlanData[];
	/** Level of the plan names. Default: `h3`. */
	nameAs?: RbTitleLevel;
	/** A line under the plans, such as whether tax is included. */
	note?: JsxRenderable;
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbPlansComposedProps = {
	/** `RbPlansIntro`, `RbPlansItems` and `RbPlansNote`, or anything else between them. */
	children: JsxRenderable;
	/** Side the parts line up on, those of `RbPlansIntro` included. Default: `start`. */
	align?: RbAlign;
	plans?: never;
	nameAs?: never;
	note?: never;
	title?: never;
	titleAs?: never;
	eyebrow?: never;
	description?: never;
};

export type RbPlansProps = RbRootProps & (RbPlansPresetProps | RbPlansComposedProps);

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
	children,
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
	if (!children && !plans?.length) return null;
	return (
		<section {...props} class={cx('rb-plans', align === 'center' && 'rb-plans--center', className)}>
			<div class="rb-plans__inner">
				{children ?? [
					<RbPlansIntro
						title={title}
						titleAs={titleAs}
						eyebrow={eyebrow}
						description={description}
						align={align}
					/>,
					<RbPlansItems>
						{plans!.map((plan) => (
							<PresetPlan {...plan} nameAs={nameAs} />
						))}
					</RbPlansItems>,
					note ? <RbPlansNote>{note}</RbPlansNote> : null,
				]}
			</div>
		</section>
	);
}

/** The heading over the plans, or nothing when it has no part of one. */
export function RbPlansIntro(props: RbIntroPartProps) {
	return <Intro {...props} />;
}

/** The row of plans, which wraps. Holds `RbPlan` parts. */
export function RbPlansItems({ class: className, ...props }: RbPartProps<HTMLUListElement>) {
	return <ul {...props} class={cx('rb-plans__items', className)} role="list" />;
}

/** A line under the plans. */
export function RbPlansNote({ class: className, ...props }: RbPartProps<HTMLParagraphElement>) {
	return <p {...props} class={cx('rb-plans__note', className)} />;
}

/** One plan, as an item of `RbPlansItems`. */
export function RbPlan({ featured, class: className, ...props }: RbPartProps<HTMLLIElement> & { featured?: boolean }) {
	return (
		<RuiCard
			{...props}
			as="li"
			class={cx('rb-plans__item', featured ? 'rb-plans__item--featured' : undefined, className)}
		/>
	);
}

/** The top of a plan: name, badge, price and sentence. */
export function RbPlanHeader(props: RbPartProps<HTMLDivElement>) {
	return <RuiCardHeader {...props} />;
}

export function RbPlanName({
	as = 'h3',
	class: className,
	...props
}: RbPartProps<HTMLHeadingElement> & { as?: RbTitleLevel }) {
	return <RuiHeadline {...props} as={as} size={false} class={cx('rb-plans__name', className)} />;
}

/** Why to choose this plan. Set `featured` on its `RbPlan` to make it stand out. */
export function RbPlanBadge({ class: className, children, ...props }: RbPartProps<HTMLParagraphElement>) {
	return (
		<p {...props} class={cx('rb-plans__badge', className)}>
			<RuiBadge>{children}</RuiBadge>
		</p>
	);
}

/** The price, written the way it should read, and what it is for. */
export function RbPlanPrice({
	per,
	class: className,
	children,
	...props
}: RbPartProps<HTMLParagraphElement> & { per?: JsxRenderable }) {
	return (
		<p {...props} class={cx('rb-plans__price', className)}>
			<span class="rb-plans__amount">{children}</span> {per}
		</p>
	);
}

export function RbPlanText({ class: className, ...props }: RbPartProps<HTMLParagraphElement>) {
	return <p {...props} class={cx('rb-plans__text', className)} />;
}

/** What a plan includes. Holds `RbPlanInclude` parts. */
export function RbPlanIncludes({ children, ...props }: RbPartProps<HTMLDivElement>) {
	return (
		<RuiCardContent {...props}>
			<ul class="rb-plans__includes" role="list">
				{children}
			</ul>
		</RuiCardContent>
	);
}

export function RbPlanInclude({ children, ...props }: RbPartProps<HTMLLIElement>) {
	return (
		<li {...props}>
			<RuiIconCheck />
			<span>{children}</span>
		</li>
	);
}

/** The link or button at the foot of a plan. */
export function RbPlanAction(props: RbPartProps<HTMLDivElement>) {
	return <RuiCardFooter {...props} />;
}

function PresetPlan({
	name,
	nameAs,
	price,
	per,
	text,
	includes = [],
	action,
	badge,
}: RbPlanData & { nameAs: RbTitleLevel }) {
	return (
		<RbPlan featured={Boolean(badge)}>
			<RbPlanHeader>
				<RbPlanName as={nameAs}>{name}</RbPlanName>
				{badge ? <RbPlanBadge>{badge}</RbPlanBadge> : null}
				<RbPlanPrice per={per}>{price}</RbPlanPrice>
				{text ? <RbPlanText>{text}</RbPlanText> : null}
			</RbPlanHeader>
			{includes.length > 0 ? (
				<RbPlanIncludes>
					{includes.map((entry) => (
						<RbPlanInclude>{entry}</RbPlanInclude>
					))}
				</RbPlanIncludes>
			) : null}
			{action ? <RbPlanAction>{action}</RbPlanAction> : null}
		</RbPlan>
	);
}
