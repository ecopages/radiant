import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import {
	RuiItem,
	RuiItemContent,
	RuiItemDescription,
	RuiItemGroup,
	RuiItemMedia,
	RuiItemTitle,
} from '@ecopages/radiant-ui/item';
import type { RbAlign, RbIntroPartProps, RbIntroProps, RbLink, RbPartProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';
import { Link } from '../../lib/link';

export type RbLinkListItemData = RbLink & {
	/** Icon or small picture. */
	media?: JsxRenderable;
	/** A few words about where the link leads. */
	note?: JsxRenderable;
};

/** The preset: the whole block from its props. */
export type RbLinkListPresetProps = Partial<RbIntroProps> & {
	/** In the order they appear. Without any, the block renders nothing. */
	links: RbLinkListItemData[];
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbLinkListComposedProps = {
	/** `RbLinkListIntro` and `RbLinkListItems`, or anything else between them. */
	children: JsxRenderable;
	/** Side the parts line up on, those of `RbLinkListIntro` included. Default: `start`. */
	align?: RbAlign;
	links?: never;
	title?: never;
	titleAs?: never;
	eyebrow?: never;
	description?: never;
};

export type RbLinkListProps = RbRootProps & (RbLinkListPresetProps | RbLinkListComposedProps);

/**
 * A named group of links, each with a few words about it.
 *
 * @cssclass rb-link-list - Root (`<section>`).
 * @cssclass rb-link-list--center - Centered heading and links.
 * @cssclass rb-link-list__inner - Heading and links.
 * @cssclass rb-link-list__items - List of links.
 * @cssclass rb-link-list__item - Link with its picture and note.
 * @cssclass rb-link-list__media - Icon or small picture.
 * @cssclass rb-link-list__text - Link and note.
 * @cssclass rb-link-list__link - Link, which covers the item.
 * @cssclass rb-link-list__note - Note.
 *
 * @cssprop --rb-link-list-gap - Space between the heading and the links. Default: `--space-5`.
 */
export function RbLinkList({
	children,
	links,
	title,
	titleAs,
	eyebrow,
	description,
	align = 'start',
	class: className,
	...props
}: RbLinkListProps) {
	if (!children && !links?.length) return null;
	return (
		<section {...props} class={cx('rb-link-list', align === 'center' && 'rb-link-list--center', className)}>
			<div class="rb-link-list__inner">
				{children ?? [
					<RbLinkListIntro
						title={title}
						titleAs={titleAs}
						eyebrow={eyebrow}
						description={description}
						align={align}
					/>,
					<RbLinkListItems>
						{links!.map(({ media, note, ...link }) => (
							<RbLinkListItem>
								{media ? <RbLinkListMedia>{media}</RbLinkListMedia> : null}
								<RbLinkListText>
									<RbLinkListLink {...link} />
									{note ? <RbLinkListNote>{note}</RbLinkListNote> : null}
								</RbLinkListText>
							</RbLinkListItem>
						))}
					</RbLinkListItems>,
				]}
			</div>
		</section>
	);
}

/** The heading over the links, or nothing when it has no part of one. */
export function RbLinkListIntro(props: RbIntroPartProps) {
	return <Intro size="sm" {...props} />;
}

/** The list. Holds `RbLinkListItem` parts. */
export function RbLinkListItems({ class: className, children, ...props }: RbPartProps<HTMLUListElement>) {
	return (
		<RuiItemGroup {...props} divided class={cx('rb-link-list__items', className)}>
			{children}
		</RuiItemGroup>
	);
}

export function RbLinkListItem({ class: className, ...props }: RbPartProps<HTMLLIElement>) {
	return <RuiItem<'li'> {...props} as="li" interactive class={cx('rb-link-list__item', className)} />;
}

/** An icon or a small picture. */
export function RbLinkListMedia({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <RuiItemMedia {...props} class={cx('rb-link-list__media', className)} />;
}

/** The link and its note. */
export function RbLinkListText({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <RuiItemContent {...props} class={cx('rb-link-list__text', className)} />;
}

/** The link, which covers the item. */
export function RbLinkListLink(link: RbLink) {
	return (
		<RuiItemTitle>
			<Link {...link} class={cx('rb-link-list__link', link.class)} />
		</RuiItemTitle>
	);
}

export function RbLinkListNote({ class: className, ...props }: RbPartProps<HTMLParagraphElement>) {
	return <RuiItemDescription {...props} class={cx('rb-link-list__note', className)} />;
}
