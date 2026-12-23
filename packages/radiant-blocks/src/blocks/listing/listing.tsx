import type { JsxRenderable } from '@ecopages/jsx';
import { RuiCard, RuiCardContent, RuiCardHeader, RuiCardMedia, RuiCardTitle } from '@ecopages/radiant-ui/card';
import { RuiChip } from '@ecopages/radiant-ui/chip';
import { cx } from '@ecopages/radiant-ui/cx';
import { RuiHeadline } from '@ecopages/radiant-ui/headline';
import type { RbIntroProps, RbRootProps, RbTitleLevel } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbListingItem = {
	title: JsxRenderable;
	/** Where the item leads. The whole item is the link's target. */
	href?: string;
	/** A date, a price or a place, already written the way it should read. */
	details?: JsxRenderable;
	summary?: JsxRenderable;
	media?: JsxRenderable;
	labels?: JsxRenderable[];
};

export type RbListingGroup = {
	/** What the items share, such as a year, a day or a kind. */
	title: JsxRenderable;
	items: RbListingItem[];
};

export type RbListingArrangement = 'list' | 'compact' | 'cards';

export type RbListingProps = RbRootProps &
	Partial<RbIntroProps> & {
		/** In the order they appear. Without any, here or in `groups`, the block renders nothing. */
		items?: RbListingItem[];
		/** Items under a title each, after those of `items`. A group without items is left out. */
		groups?: RbListingGroup[];
		/** `list` has room for a summary, `compact` is one line each, `cards` is a grid. Default: `list`. */
		arrangement?: RbListingArrangement;
		/** Level of the group titles. Default: `h3`. */
		groupTitleAs?: RbTitleLevel;
		/** Level of the item titles. Default: `h3`, or `h4` with groups. */
		itemTitleAs?: RbTitleLevel;
		/** After the items, such as a link to all of them. */
		more?: JsxRenderable;
	};

/**
 * A list of posts, projects, books, products, talks or events.
 *
 * @cssclass rb-listing - Root (`<section>`).
 * @cssclass rb-listing--list - One item under another, with a summary.
 * @cssclass rb-listing--compact - One line per item.
 * @cssclass rb-listing--cards - Grid of cards.
 * @cssclass rb-listing--center - Centered text.
 * @cssclass rb-listing__inner - Heading, items and what follows.
 * @cssclass rb-listing__group - Title and items of a group.
 * @cssclass rb-listing__group-title - Title of a group.
 * @cssclass rb-listing__items - List of items.
 * @cssclass rb-listing__item - Item.
 * @cssclass rb-listing__media - Picture of an item.
 * @cssclass rb-listing__text - Text of an item.
 * @cssclass rb-listing__title - Title of an item.
 * @cssclass rb-listing__details - Date, price or place.
 * @cssclass rb-listing__summary - Summary.
 * @cssclass rb-listing__labels - List of labels.
 * @cssclass rb-listing__more - After the items.
 *
 * @cssprop --rb-listing-gap - Space between the heading and the items. Default: `--space-8`.
 * @cssprop --rb-listing-card - Narrowest card. Default: `16rem`.
 * @cssprop --rb-listing-media - Width of the picture in a list. Default: `12rem`.
 */
export function RbListing({
	items = [],
	groups = [],
	arrangement = 'list',
	groupTitleAs = 'h3',
	itemTitleAs = groups.length > 0 ? 'h4' : 'h3',
	more,
	title,
	titleAs,
	eyebrow,
	description,
	align = 'start',
	class: className,
	...props
}: RbListingProps) {
	const filled = groups.filter((group) => group.items.length > 0);
	if (items.length === 0 && filled.length === 0) return null;
	const list = { arrangement, titleAs: itemTitleAs };
	return (
		<section
			{...props}
			class={cx(
				'rb-listing',
				`rb-listing--${arrangement}`,
				align === 'center' && 'rb-listing--center',
				className,
			)}
		>
			<div class="rb-listing__inner">
				<Intro title={title} titleAs={titleAs} eyebrow={eyebrow} description={description} align={align} />
				{items.length > 0 ? <Items {...list} items={items} /> : null}
				{filled.map((group) => (
					<div class="rb-listing__group">
						<RuiHeadline as={groupTitleAs} size={false} class="rb-listing__group-title">
							{group.title}
						</RuiHeadline>
						<Items {...list} items={group.items} />
					</div>
				))}
				{more ? <div class="rb-listing__more">{more}</div> : null}
			</div>
		</section>
	);
}

type ItemProps = RbListingItem & { titleAs: RbTitleLevel };

type ItemsProps = { items: RbListingItem[]; arrangement: RbListingArrangement; titleAs: RbTitleLevel };

function Items({ items, arrangement, titleAs }: ItemsProps) {
	const Item = arrangement === 'cards' ? CardItem : RowItem;
	return (
		<ul class="rb-listing__items" role="list">
			{items.map((item) => (
				<Item {...item} titleAs={titleAs} />
			))}
		</ul>
	);
}

function CardItem({ media, summary, labels, ...item }: ItemProps) {
	return (
		<RuiCard as="li" interactive={item.href !== undefined} class="rb-listing__item">
			{media ? <RuiCardMedia class="rb-listing__media">{media}</RuiCardMedia> : null}
			<RuiCardHeader>
				<RuiCardTitle as={item.titleAs} class="rb-listing__title">
					<ItemLink {...item} />
				</RuiCardTitle>
				<Details {...item} />
			</RuiCardHeader>
			{summary || labels?.length ? (
				<RuiCardContent class="rb-listing__text">
					{summary ? <p class="rb-listing__summary">{summary}</p> : null}
					<Labels labels={labels} />
				</RuiCardContent>
			) : null}
		</RuiCard>
	);
}

function RowItem({ media, summary, labels, ...item }: ItemProps) {
	return (
		<li class="rb-listing__item">
			{media ? <div class="rb-listing__media">{media}</div> : null}
			<div class="rb-listing__text">
				<RuiHeadline as={item.titleAs} size={false} class="rb-listing__title">
					<ItemLink {...item} />
				</RuiHeadline>
				<Details {...item} />
				{summary ? <p class="rb-listing__summary">{summary}</p> : null}
				<Labels labels={labels} />
			</div>
		</li>
	);
}

function ItemLink({ title, href }: Pick<ItemProps, 'title' | 'href'>) {
	return href === undefined ? title : <a href={href}>{title}</a>;
}

function Details({ details }: Pick<ItemProps, 'details'>) {
	return details ? <p class="rb-listing__details">{details}</p> : null;
}

function Labels({ labels = [] }: Pick<RbListingItem, 'labels'>) {
	return labels.length > 0 ? (
		<ul class="rb-listing__labels" role="list">
			{labels.map((label) => (
				<li>
					<RuiChip variant="muted">{label}</RuiChip>
				</li>
			))}
		</ul>
	) : null;
}
