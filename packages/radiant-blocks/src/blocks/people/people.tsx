import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import { RuiHeadline } from '@ecopages/radiant-ui/headline';
import type { RbIntroProps, RbLink, RbRootProps, RbTitleLevel } from '../../lib/block-props';
import { Intro } from '../../lib/intro';
import { Link } from '../../lib/link';

export type RbPerson = {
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

export type RbPeopleProps = RbRootProps &
	Partial<RbIntroProps> & {
		/** In the order they appear. Without any, the block renders nothing. */
		people: RbPerson[];
		/** Level of the names. Default: `h3`. */
		nameAs?: RbTitleLevel;
	};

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
	if (people.length === 0) return null;
	return (
		<section {...props} class={cx('rb-people', align === 'center' && 'rb-people--center', className)}>
			<div class="rb-people__inner">
				<Intro title={title} titleAs={titleAs} eyebrow={eyebrow} description={description} align={align} />
				<ul class="rb-people__items" role="list">
					{people.map((person) => (
						<Person {...person} nameAs={nameAs} />
					))}
				</ul>
			</div>
		</section>
	);
}

function Person({ name, nameAs, role, text, media, links = [] }: RbPerson & { nameAs: RbTitleLevel }) {
	return (
		<li class="rb-people__item">
			{media ? <div class="rb-people__media">{media}</div> : null}
			<RuiHeadline as={nameAs} size={false} class="rb-people__name">
				{name}
			</RuiHeadline>
			{role ? <p class="rb-people__role">{role}</p> : null}
			{text ? <p class="rb-people__text">{text}</p> : null}
			{links.length > 0 ? (
				<ul class="rb-people__links" role="list">
					{links.map((link) => (
						<li>
							<Link {...link} />
						</li>
					))}
				</ul>
			) : null}
		</li>
	);
}
