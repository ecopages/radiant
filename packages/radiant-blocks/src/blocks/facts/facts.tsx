import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import { RuiHeadline } from '@ecopages/radiant-ui/headline';
import type { RbIntroPartProps, RbIntroProps, RbPartProps, RbRootProps, RbTitleLevel } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbFactData = {
	name: JsxRenderable;
	/** One value, or several under the same name. */
	value: JsxRenderable | JsxRenderable[];
};

export type RbFactGroupData = {
	/** What the facts of the group have in common. */
	title?: JsxRenderable;
	facts: RbFactData[];
};

/** The preset: the whole block from its props. */
export type RbFactsPresetProps = Partial<Omit<RbIntroProps, 'align'>> & {
	/** Without any fact, the block renders nothing. */
	groups: RbFactGroupData[];
	/** Level of the group titles. Default: `h3`. */
	groupTitleAs?: RbTitleLevel;
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbFactsComposedProps = {
	/** `RbFactsIntro` and `RbFactGroup` parts, or anything else between them. */
	children: JsxRenderable;
	groups?: never;
	groupTitleAs?: never;
	title?: never;
	titleAs?: never;
	eyebrow?: never;
	description?: never;
};

export type RbFactsProps = RbRootProps & (RbFactsPresetProps | RbFactsComposedProps);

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
	children,
	groups = [],
	groupTitleAs = 'h3',
	title,
	titleAs,
	eyebrow,
	description,
	class: className,
	...props
}: RbFactsProps) {
	const filled = groups.filter((group) => group.facts.length > 0);
	if (!children && filled.length === 0) return null;
	return (
		<div {...(props as RbRootProps<HTMLDivElement>)} class={cx('rb-facts', className)}>
			<div class="rb-facts__inner">
				{children ?? [
					<RbFactsIntro title={title} titleAs={titleAs} eyebrow={eyebrow} description={description} />,
					filled.map((group) => (
						<RbFactGroup>
							{group.title ? <RbFactGroupTitle as={groupTitleAs}>{group.title}</RbFactGroupTitle> : null}
							<RbFactList>
								{group.facts.map(({ name, value }) => (
									<RbFact>
										<RbFactName>{name}</RbFactName>
										{(Array.isArray(value) ? value : [value]).map((entry) => (
											<RbFactValue>{entry}</RbFactValue>
										))}
									</RbFact>
								))}
							</RbFactList>
						</RbFactGroup>
					)),
				]}
			</div>
		</div>
	);
}

/** The heading over the groups, or nothing when it has no part of one. */
export function RbFactsIntro(props: Omit<RbIntroPartProps, 'align'>) {
	return <Intro size="md" {...props} />;
}

/** A title and a list of facts. */
export function RbFactGroup({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-facts__group', className)} />;
}

export function RbFactGroupTitle({
	as = 'h3',
	class: className,
	...props
}: RbPartProps<HTMLHeadingElement> & { as?: RbTitleLevel }) {
	return <RuiHeadline {...props} as={as} size={false} class={cx('rb-facts__group-title', className)} />;
}

/** The description list. Holds `RbFact` parts. */
export function RbFactList({ class: className, ...props }: RbPartProps<HTMLDListElement>) {
	return <dl {...props} class={cx('rb-facts__list', className)} />;
}

/** One name and its values. */
export function RbFact({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-facts__fact', className)} />;
}

export function RbFactName({ class: className, ...props }: RbPartProps) {
	return <dt {...props} class={cx('rb-facts__name', className)} />;
}

export function RbFactValue({ class: className, ...props }: RbPartProps) {
	return <dd {...props} class={cx('rb-facts__value', className)} />;
}
