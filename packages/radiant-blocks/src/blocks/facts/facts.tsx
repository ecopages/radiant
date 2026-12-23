import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import { RuiHeadline } from '@ecopages/radiant-ui/headline';
import type { RbIntroProps, RbRootProps, RbTitleLevel } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbFact = {
	name: JsxRenderable;
	/** One value, or several under the same name. */
	value: JsxRenderable | JsxRenderable[];
};

export type RbFactGroup = {
	/** What the facts of the group have in common. */
	title?: JsxRenderable;
	facts: RbFact[];
};

export type RbFactsProps = RbRootProps &
	Partial<Omit<RbIntroProps, 'align'>> & {
		/** Without any fact, the block renders nothing. */
		groups: RbFactGroup[];
		/** Level of the group titles. Default: `h3`. */
		groupTitleAs?: RbTitleLevel;
	};

/**
 * Names and their values: what an event costs, what a product is made of, or what is on someone's desk.
 *
 * @cssclass rb-facts - Root (`<div>`), so it also fits inside another block.
 * @cssclass rb-facts__inner - Heading and groups.
 * @cssclass rb-facts__group - Group.
 * @cssclass rb-facts__group-title - Title of a group.
 * @cssclass rb-facts__list - Description list.
 * @cssclass rb-facts__fact - Name and its values.
 * @cssclass rb-facts__name - Name.
 * @cssclass rb-facts__value - Value.
 *
 * @cssprop --rb-facts-name - Width of the names, once there is room beside them. Default: `12rem`.
 * @cssprop --rb-facts-gap - Space between groups. Default: `--space-8`.
 */
export function RbFacts({
	groups,
	groupTitleAs = 'h3',
	title,
	titleAs,
	eyebrow,
	description,
	class: className,
	...props
}: RbFactsProps) {
	const filled = groups.filter((group) => group.facts.length > 0);
	if (filled.length === 0) return null;
	return (
		<div {...(props as RbRootProps<HTMLDivElement>)} class={cx('rb-facts', className)}>
			<div class="rb-facts__inner">
				<Intro size="md" title={title} titleAs={titleAs} eyebrow={eyebrow} description={description} />
				{filled.map((group) => (
					<div class="rb-facts__group">
						{group.title ? (
							<RuiHeadline as={groupTitleAs} size={false} class="rb-facts__group-title">
								{group.title}
							</RuiHeadline>
						) : null}
						<dl class="rb-facts__list">
							{group.facts.map(({ name, value }) => (
								<div class="rb-facts__fact">
									<dt class="rb-facts__name">{name}</dt>
									{(Array.isArray(value) ? value : [value]).map((entry) => (
										<dd class="rb-facts__value">{entry}</dd>
									))}
								</div>
							))}
						</dl>
					</div>
				))}
			</div>
		</div>
	);
}
