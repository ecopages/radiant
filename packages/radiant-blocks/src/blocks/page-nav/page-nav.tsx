import type { JsxRenderable } from '@ecopages/jsx';
import type { JSX } from '@ecopages/jsx/jsx-runtime';
import { cx } from '@ecopages/radiant-ui/cx';
import { RuiIconChevronLeft, RuiIconChevronRight } from '@ecopages/radiant-ui/icons';
import { RuiItem, RuiItemContent, RuiItemMedia, RuiItemTitle } from '@ecopages/radiant-ui/item';
import {
	getPageItems,
	RuiPaginationEllipsis,
	RuiPaginationLink,
	RuiPaginationList,
} from '@ecopages/radiant-ui/pagination/view';
import type { RbPartProps, RbRootProps } from '../../lib/block-props';

/** The page before or after this one. */
export type RbPageNavNeighbourData = {
	href: string;
	/** Name of the page, such as the title of a post. */
	title: JsxRenderable;
};

/** Numbered pagination: all three of `page`, `pageCount` and `getHref`, or none. */
export type RbPageNavNumbersProps =
	| {
			/** The page the reader is on, from 1. */
			page: number;
			/** How many pages there are. With one or none, no numbers are drawn. */
			pageCount: number;
			/** Address of a page. */
			getHref: (page: number) => string;
			/** Pages shown on each side of the current one. Default: `1`. */
			siblingCount?: number;
			/** Accessible name of a page's link, such as `Page 3`. Keep the number in it. Default: the number. */
			pageLabel?: (page: number) => string;
	  }
	| { page?: never; pageCount?: never; getHref?: never; siblingCount?: never; pageLabel?: never };

/** The preset: the whole block from its props. */
export type RbPageNavPresetProps = RbPageNavNumbersProps & {
	/** The page before this one, with its title. */
	previous?: RbPageNavNeighbourData;
	/** The page after this one, with its title. */
	next?: RbPageNavNeighbourData;
	/** The word for the way back, such as `Previous` or `Older`. */
	previousLabel: JsxRenderable;
	/** The word for the way on, such as `Next` or `Newer`. */
	nextLabel: JsxRenderable;
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbPageNavComposedProps = {
	/** `RbPageNavPrevious`, `RbPageNavNext` and `RbPageNavPages`, or anything else between them. */
	children: JsxRenderable;
	previous?: never;
	next?: never;
	previousLabel?: never;
	nextLabel?: never;
	page?: never;
	pageCount?: never;
	getHref?: never;
	siblingCount?: never;
	pageLabel?: never;
};

export type RbPageNavProps = RbRootProps & {
	/** Accessible name of the navigation, such as `More posts` or `Pages of results`. */
	label: string;
} & (RbPageNavPresetProps | RbPageNavComposedProps);

/**
 * The ways to the neighbouring pages: links with their titles, numbers, or both. Real links, so it needs no script.
 *
 * @remarks
 * The first page has no link back and the last none on. With nowhere to go at all, the props form renders nothing.
 *
 * @cssclass rb-page-nav - Root (`<nav>`).
 * @cssclass rb-page-nav__inner - Links and numbers.
 * @cssclass rb-page-nav__previous - Box of the link to the page before (`RuiItem`).
 * @cssclass rb-page-nav__next - Box of the link to the page after (`RuiItem`).
 * @cssclass rb-page-nav__direction - Its word, such as "Previous".
 * @cssclass rb-page-nav__title - Its title.
 * @cssclass rb-page-nav__pages - List of numbered links.
 * @cssclass rb-page-nav__item - Item of that list.
 * @cssclass rb-page-nav__page - Link to a numbered page; `aria-current="page"` for the one the reader is on.
 * @cssclass rb-page-nav__step - Link one page back or on, among the numbers.
 * @cssclass rb-page-nav__word - Its word, which only a screen reader gets where the block is narrow.
 * @cssclass rb-page-nav__gap - Pages left out.
 *
 * @cssprop --rb-page-nav-justify - Where the numbers sit in their row, such as `center`. Default: `flex-start`.
 */
export function RbPageNav({
	children,
	label,
	previous,
	next,
	previousLabel,
	nextLabel,
	page,
	pageCount,
	getHref,
	siblingCount,
	pageLabel,
	class: className,
	...props
}: RbPageNavProps) {
	const numbered = getHref !== undefined && pageCount !== undefined && Math.floor(pageCount) > 1;
	if (!children && !previous && !next && !numbered) return null;
	return (
		<nav {...props} class={cx('rb-page-nav', className)} aria-label={label}>
			<div class="rb-page-nav__inner">
				{children ?? [
					previous ? (
						<RbPageNavPrevious href={previous.href} label={previousLabel}>
							{previous.title}
						</RbPageNavPrevious>
					) : null,
					next ? (
						<RbPageNavNext href={next.href} label={nextLabel}>
							{next.title}
						</RbPageNavNext>
					) : null,
					numbered ? (
						<PresetPages
							page={page!}
							pageCount={pageCount}
							getHref={getHref}
							siblingCount={siblingCount}
							pageLabel={pageLabel}
							previousLabel={previousLabel}
							nextLabel={nextLabel}
						/>
					) : null,
				]}
			</div>
		</nav>
	);
}

export type RbPageNavNeighbourProps = JSX.IntrinsicElements['a'] & {
	href: string;
	/** The word for this way, such as `Previous`. */
	label: JsxRenderable;
};

/** The word and title of a neighbour, in one link that covers its box, so the link is named after both. */
function NeighbourLink({ label, children, ...props }: RbPageNavNeighbourProps) {
	return (
		<RuiItemContent>
			<RuiItemTitle>
				<a {...props}>
					<span class="rb-page-nav__direction">{label}</span>{' '}
					<span class="rb-page-nav__title">{children}</span>
				</a>
			</RuiItemTitle>
		</RuiItemContent>
	);
}

/**
 * A link to the page before, with its title as `children`, in a `RuiItem`. `class` goes to the box, the other
 * attributes to its link.
 */
export function RbPageNavPrevious({ class: className, ...props }: RbPageNavNeighbourProps) {
	return (
		<RuiItem variant="outlined" interactive class={cx('rb-page-nav__previous', className as string | undefined)}>
			<RuiItemMedia>
				<RuiIconChevronLeft />
			</RuiItemMedia>
			<NeighbourLink rel="prev" {...props} />
		</RuiItem>
	);
}

/**
 * A link to the page after, with its title as `children`, in a `RuiItem`. `class` goes to the box, the other
 * attributes to its link.
 */
export function RbPageNavNext({ class: className, ...props }: RbPageNavNeighbourProps) {
	return (
		<RuiItem variant="outlined" interactive class={cx('rb-page-nav__next', className as string | undefined)}>
			<NeighbourLink rel="next" {...props} />
			<RuiItemMedia>
				<RuiIconChevronRight />
			</RuiItemMedia>
		</RuiItem>
	);
}

/**
 * The list of numbered links, a `RuiPaginationList`. Holds `RbPageNavPage`, `RbPageNavStep` and `RbPageNavGap` parts.
 */
export function RbPageNavPages({ class: className, ...props }: RbPartProps<HTMLUListElement>) {
	return <RuiPaginationList {...props} class={cx('rb-page-nav__pages', className)} />;
}

export type RbPageNavPageProps = RbPartProps<HTMLAnchorElement> & {
	href: string;
	/** The page the reader is on. */
	current?: boolean;
};

/** A link to a numbered page, a `RuiPaginationLink`, as an item of `RbPageNavPages`. */
export function RbPageNavPage({ class: className, ...props }: RbPageNavPageProps) {
	return (
		<li class="rb-page-nav__item">
			<RuiPaginationLink {...props} square class={cx('rb-page-nav__page', className)} />
		</li>
	);
}

export type RbPageNavStepProps = RbPartProps<HTMLAnchorElement> & {
	href: string;
	direction: 'previous' | 'next';
};

/**
 * A link one page back or on, a `RuiPaginationLink`, as an item of `RbPageNavPages`. Its `children` are the word for
 * the way, shown beside an arrow. Leave it out on the first or the last page.
 */
export function RbPageNavStep({ direction, children, class: className, ...props }: RbPageNavStepProps) {
	const previous = direction === 'previous';
	return (
		<li class="rb-page-nav__item">
			<RuiPaginationLink {...props} rel={previous ? 'prev' : 'next'} class={cx('rb-page-nav__step', className)}>
				{previous ? <RuiIconChevronLeft /> : null}
				<span class="rb-page-nav__word">{children}</span>
				{previous ? null : <RuiIconChevronRight />}
			</RuiPaginationLink>
		</li>
	);
}

/**
 * Stands for the pages left out, a `RuiPaginationEllipsis`, as an item of `RbPageNavPages`. A screen reader passes
 * over it.
 */
export function RbPageNavGap({ class: className, ...props }: RbPartProps<HTMLLIElement>) {
	return <RuiPaginationEllipsis {...props} class={cx('rb-page-nav__item', 'rb-page-nav__gap', className)} />;
}

type PresetPagesProps = {
	page: number;
	pageCount: number;
	getHref: (page: number) => string;
	siblingCount?: number;
	pageLabel?: (page: number) => string;
	previousLabel: JsxRenderable;
	nextLabel: JsxRenderable;
};

function PresetPages({
	page,
	pageCount,
	getHref,
	siblingCount = 1,
	pageLabel,
	previousLabel,
	nextLabel,
}: PresetPagesProps) {
	const count = Math.floor(pageCount);
	const current = Math.min(Math.max(1, Math.floor(page) || 1), count);
	const siblings = Math.max(0, Math.floor(siblingCount) || 0);
	return (
		<RbPageNavPages>
			{current > 1 ? (
				<RbPageNavStep direction="previous" href={getHref(current - 1)}>
					{previousLabel}
				</RbPageNavStep>
			) : null}
			{getPageItems(current, count, siblings).map((item) =>
				typeof item === 'number' ? (
					<RbPageNavPage href={getHref(item)} current={item === current} aria-label={pageLabel?.(item)}>
						{item}
					</RbPageNavPage>
				) : (
					<RbPageNavGap />
				),
			)}
			{current < count ? (
				<RbPageNavStep direction="next" href={getHref(current + 1)}>
					{nextLabel}
				</RbPageNavStep>
			) : null}
		</RbPageNavPages>
	);
}
