import type { JsxRenderable } from '@ecopages/jsx';
import { RuiCard, RuiCardContent, RuiCardHeader, RuiCardMedia, RuiCardTitle } from '@ecopages/radiant-ui/card';
import { RuiChip } from '@ecopages/radiant-ui/chip';
import { cx } from '@ecopages/radiant-ui/cx';
import { RuiHeadline } from '@ecopages/radiant-ui/headline';
import type {
	RbAlign,
	RbIntroPartProps,
	RbIntroProps,
	RbPartProps,
	RbRootProps,
	RbTitleLevel,
} from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbListingItemData = {
	title: JsxRenderable;
	/** Where the item leads. The whole item is the link's target. */
	href?: string;
	/** A date, a price or a place, already written the way it should read. */
	details?: JsxRenderable;
	summary?: JsxRenderable;
	media?: JsxRenderable;
	labels?: JsxRenderable[];
};

export type RbListingGroupData = {
	/** What the items share, such as a year, a day or a kind. */
	title: JsxRenderable;
	items: RbListingItemData[];
};

export type RbListingArrangement = 'list' | 'compact' | 'cards';

/** The preset: the whole block from its props. */
export type RbListingPresetProps = Partial<RbIntroProps> & {
	/** In the order they appear. Without any, here or in `groups`, the block renders nothing. */
	items?: RbListingItemData[];
	/** Items under a title each, after those of `items`. A group without items is left out. */
	groups?: RbListingGroupData[];
	/** Level of the group titles. Default: `h3`. */
	groupTitleAs?: RbTitleLevel;
	/** Level of the item titles. Default: `h3`, or `h4` with groups. */
	itemTitleAs?: RbTitleLevel;
	/** After the items, such as a link to all of them. */
	more?: JsxRenderable;
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbListingComposedProps = {
	/** `RbListingIntro`, `RbListingItems`, `RbListingGroup` and `RbListingMore`, or anything else between them. */
	children: JsxRenderable;
	/** Side the parts line up on, those of `RbListingIntro` included. Default: `start`. */
	align?: RbAlign;
	items?: never;
	groups?: never;
	groupTitleAs?: never;
	itemTitleAs?: never;
	more?: never;
	title?: never;
	titleAs?: never;
	eyebrow?: never;
	description?: never;
};

export type RbListingProps = RbRootProps &
	(RbListingPresetProps | RbListingComposedProps) & {
		/**
		 * `list` has room for a summary, `compact` is one line each, `cards` is a grid. Default: `list`. In the composed
		 * form, `cards` holds `RbListingCard` parts and the others `RbListingItem` parts.
		 */
		arrangement?: RbListingArrangement;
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
	children,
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
	if (!children && items.length === 0 && filled.length === 0) return null;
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
				{children ?? [
					<RbListingIntro
						title={title}
						titleAs={titleAs}
						eyebrow={eyebrow}
						description={description}
						align={align}
					/>,
					items.length > 0 ? <PresetItems {...list} items={items} /> : null,
					filled.map((group) => (
						<RbListingGroup>
							<RbListingGroupTitle as={groupTitleAs}>{group.title}</RbListingGroupTitle>
							<PresetItems {...list} items={group.items} />
						</RbListingGroup>
					)),
					more ? <RbListingMore>{more}</RbListingMore> : null,
				]}
			</div>
		</section>
	);
}

/** The heading over the items, or nothing when it has no part of one. */
export function RbListingIntro(props: RbIntroPartProps) {
	return <Intro {...props} />;
}

/**
 * A title and its items.
 *
 * @remarks
 * The title of a group and the titles of its items are both `h3` unless told otherwise. Set `as="h4"` on each
 * `RbListingTitle` or `RbListingCardTitle` under it, so the items sit below their group in the outline.
 */
export function RbListingGroup({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-listing__group', className)} />;
}

export function RbListingGroupTitle({
	as = 'h3',
	class: className,
	...props
}: RbPartProps<HTMLHeadingElement> & { as?: RbTitleLevel }) {
	return <RuiHeadline {...props} as={as} size={false} class={cx('rb-listing__group-title', className)} />;
}

/** The list or grid. Holds `RbListingItem` or `RbListingCard` parts. */
export function RbListingItems({ class: className, ...props }: RbPartProps<HTMLUListElement>) {
	return <ul {...props} class={cx('rb-listing__items', className)} role="list" />;
}

/** One item of a `list` or `compact` listing. */
export function RbListingItem({ class: className, ...props }: RbPartProps<HTMLLIElement>) {
	return <li {...props} class={cx('rb-listing__item', className)} />;
}

/** The picture of an `RbListingItem`. */
export function RbListingMedia({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-listing__media', className)} />;
}

/** The text of an `RbListingItem`, beside its picture. */
export function RbListingText({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-listing__text', className)} />;
}

/** The title of an `RbListingItem`, a link with `href`. Default: `h3`; set `as="h4"` under a group title. */
export function RbListingTitle({
	as = 'h3',
	href,
	class: className,
	children,
	...props
}: RbPartProps<HTMLHeadingElement> & { as?: RbTitleLevel; href?: string }) {
	return (
		<RuiHeadline {...props} as={as} size={false} class={cx('rb-listing__title', className)}>
			{itemLink(children, href)}
		</RuiHeadline>
	);
}

/** One item of a `cards` listing. Set `interactive` when its title is a link. */
export function RbListingCard({
	interactive = false,
	class: className,
	...props
}: RbPartProps<HTMLLIElement> & { interactive?: boolean }) {
	return <RuiCard {...props} as="li" interactive={interactive} class={cx('rb-listing__item', className)} />;
}

/** The picture of an `RbListingCard`. */
export function RbListingCardMedia({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <RuiCardMedia {...props} class={cx('rb-listing__media', className)} />;
}

/** The top of an `RbListingCard`: title and details. */
export function RbListingCardHeader(props: RbPartProps<HTMLDivElement>) {
	return <RuiCardHeader {...props} />;
}

/** The title of an `RbListingCard`, a link with `href`. Default: `h3`; set `as="h4"` under a group title. */
export function RbListingCardTitle({
	as = 'h3',
	href,
	class: className,
	children,
	...props
}: RbPartProps<HTMLHeadingElement> & { as?: RbTitleLevel; href?: string }) {
	return (
		<RuiCardTitle {...props} as={as} class={cx('rb-listing__title', className)}>
			{itemLink(children, href)}
		</RuiCardTitle>
	);
}

/** The text of an `RbListingCard`: summary and labels. */
export function RbListingCardContent({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <RuiCardContent {...props} class={cx('rb-listing__text', className)} />;
}

/** A date, a price or a place. */
export function RbListingDetails({ class: className, ...props }: RbPartProps<HTMLParagraphElement>) {
	return <p {...props} class={cx('rb-listing__details', className)} />;
}

export function RbListingSummary({ class: className, ...props }: RbPartProps<HTMLParagraphElement>) {
	return <p {...props} class={cx('rb-listing__summary', className)} />;
}

/** A list of labels. Holds `RbListingLabel` parts. */
export function RbListingLabels({ class: className, ...props }: RbPartProps<HTMLUListElement>) {
	return <ul {...props} class={cx('rb-listing__labels', className)} role="list" />;
}

export function RbListingLabel({ children, ...props }: RbPartProps<HTMLLIElement>) {
	return (
		<li {...props}>
			<RuiChip variant="muted">{children}</RuiChip>
		</li>
	);
}

/** What follows the items, such as a link to all of them. */
export function RbListingMore({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-listing__more', className)} />;
}

type PresetItemProps = RbListingItemData & { titleAs: RbTitleLevel };

type PresetItemsProps = { items: RbListingItemData[]; arrangement: RbListingArrangement; titleAs: RbTitleLevel };

function PresetItems({ items, arrangement, titleAs }: PresetItemsProps) {
	const Item = arrangement === 'cards' ? PresetCard : PresetRow;
	return (
		<RbListingItems>
			{items.map((item) => (
				<Item {...item} titleAs={titleAs} />
			))}
		</RbListingItems>
	);
}

function PresetCard({ title, titleAs, href, details, media, summary, labels }: PresetItemProps) {
	return (
		<RbListingCard interactive={href !== undefined}>
			{media ? <RbListingCardMedia>{media}</RbListingCardMedia> : null}
			<RbListingCardHeader>
				<RbListingCardTitle as={titleAs} href={href}>
					{title}
				</RbListingCardTitle>
				{details ? <RbListingDetails>{details}</RbListingDetails> : null}
			</RbListingCardHeader>
			{summary || labels?.length ? (
				<RbListingCardContent>
					{summary ? <RbListingSummary>{summary}</RbListingSummary> : null}
					{presetLabels(labels)}
				</RbListingCardContent>
			) : null}
		</RbListingCard>
	);
}

function PresetRow({ title, titleAs, href, details, media, summary, labels }: PresetItemProps) {
	return (
		<RbListingItem>
			{media ? <RbListingMedia>{media}</RbListingMedia> : null}
			<RbListingText>
				<RbListingTitle as={titleAs} href={href}>
					{title}
				</RbListingTitle>
				{details ? <RbListingDetails>{details}</RbListingDetails> : null}
				{summary ? <RbListingSummary>{summary}</RbListingSummary> : null}
				{presetLabels(labels)}
			</RbListingText>
		</RbListingItem>
	);
}

function itemLink(title: JsxRenderable, href: string | undefined) {
	return href === undefined ? title : <a href={href}>{title}</a>;
}

function presetLabels(labels: JsxRenderable[] = []) {
	return labels.length > 0 ? (
		<RbListingLabels>
			{labels.map((label) => (
				<RbListingLabel>{label}</RbListingLabel>
			))}
		</RbListingLabels>
	) : null;
}
