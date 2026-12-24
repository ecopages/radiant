import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import { RuiHeadline } from '@ecopages/radiant-ui/headline';
import type {
	RbAlign,
	RbIntroPartProps,
	RbIntroProps,
	RbLink,
	RbPartProps,
	RbRootProps,
	RbTitleLevel,
} from '../../lib/block-props';
import { Intro } from '../../lib/intro';
import { Link } from '../../lib/link';

export type RbPersonData = {
	name: JsxRenderable;
	/** What they do. */
	role?: JsxRenderable;
	/** A sentence about them. */
	text?: JsxRenderable;
	/** Portrait, such as an avatar. Leave its text alternative empty: the name is beside it. */
	media?: JsxRenderable;
	/** Where else to find them. */
	links?: RbLink[];
};

/** The preset: the whole block from its props. */
export type RbPeoplePresetProps = Partial<RbIntroProps> & {
	/** In the order they appear. Without any, the block renders nothing. */
	people: RbPersonData[];
	/** Level of the names. Default: `h3`. */
	nameAs?: RbTitleLevel;
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbPeopleComposedProps = {
	/** `RbPeopleIntro` and `RbPeopleItems`, or anything else between them. */
	children: JsxRenderable;
	/** Side the parts line up on, those of `RbPeopleIntro` included. Default: `start`. */
	align?: RbAlign;
	people?: never;
	nameAs?: never;
	title?: never;
	titleAs?: never;
	eyebrow?: never;
	description?: never;
};

export type RbPeopleProps = RbRootProps & (RbPeoplePresetProps | RbPeopleComposedProps);

/**
 * Speakers, makers or a team.
 *
 * @cssclass rb-people - Root (`<section>`).
 * @cssclass rb-people--center - Centered text.
 * @cssclass rb-people__inner - Heading and people.
 * @cssclass rb-people__items - Grid of people.
 * @cssclass rb-people__item - Person.
 * @cssclass rb-people__media - Portrait.
 * @cssclass rb-people__name - Name.
 * @cssclass rb-people__role - What they do.
 * @cssclass rb-people__text - Sentence.
 * @cssclass rb-people__links - List of links.
 *
 * @cssprop --rb-people-column - Narrowest person. Default: `13rem`.
 * @cssprop --rb-people-portrait - Width of a portrait that is not an avatar. Default: `6rem`.
 */
export function RbPeople({
	children,
	people,
	nameAs = 'h3',
	title,
	titleAs,
	eyebrow,
	description,
	align = 'start',
	class: className,
	...props
}: RbPeopleProps) {
	if (!children && !people?.length) return null;
	return (
		<section {...props} class={cx('rb-people', align === 'center' && 'rb-people--center', className)}>
			<div class="rb-people__inner">
				{children ?? [
					<RbPeopleIntro
						title={title}
						titleAs={titleAs}
						eyebrow={eyebrow}
						description={description}
						align={align}
					/>,
					<RbPeopleItems>
						{people!.map((person) => (
							<PresetPerson {...person} nameAs={nameAs} />
						))}
					</RbPeopleItems>,
				]}
			</div>
		</section>
	);
}

/** The heading over the people, or nothing when it has no part of one. */
export function RbPeopleIntro(props: RbIntroPartProps) {
	return <Intro {...props} />;
}

/** The grid. Holds `RbPerson` parts. */
export function RbPeopleItems({ class: className, ...props }: RbPartProps<HTMLUListElement>) {
	return <ul {...props} class={cx('rb-people__items', className)} role="list" />;
}

/** One person, as an item of `RbPeopleItems`. */
export function RbPerson({ class: className, ...props }: RbPartProps<HTMLLIElement>) {
	return <li {...props} class={cx('rb-people__item', className)} />;
}

/** A portrait. */
export function RbPersonMedia({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-people__media', className)} />;
}

export function RbPersonName({
	as = 'h3',
	class: className,
	...props
}: RbPartProps<HTMLHeadingElement> & { as?: RbTitleLevel }) {
	return <RuiHeadline {...props} as={as} size={false} class={cx('rb-people__name', className)} />;
}

/** What they do. */
export function RbPersonRole({ class: className, ...props }: RbPartProps<HTMLParagraphElement>) {
	return <p {...props} class={cx('rb-people__role', className)} />;
}

/** A sentence about them. */
export function RbPersonText({ class: className, ...props }: RbPartProps<HTMLParagraphElement>) {
	return <p {...props} class={cx('rb-people__text', className)} />;
}

/** A list of links. Holds `RbPersonLink` parts. */
export function RbPersonLinks({ class: className, ...props }: RbPartProps<HTMLUListElement>) {
	return <ul {...props} class={cx('rb-people__links', className)} role="list" />;
}

export function RbPersonLink(link: RbLink) {
	return (
		<li>
			<Link {...link} />
		</li>
	);
}

function PresetPerson({ name, nameAs, role, text, media, links = [] }: RbPersonData & { nameAs: RbTitleLevel }) {
	return (
		<RbPerson>
			{media ? <RbPersonMedia>{media}</RbPersonMedia> : null}
			<RbPersonName as={nameAs}>{name}</RbPersonName>
			{role ? <RbPersonRole>{role}</RbPersonRole> : null}
			{text ? <RbPersonText>{text}</RbPersonText> : null}
			{links.length > 0 ? (
				<RbPersonLinks>
					{links.map((link) => (
						<RbPersonLink {...link} />
					))}
				</RbPersonLinks>
			) : null}
		</RbPerson>
	);
}
