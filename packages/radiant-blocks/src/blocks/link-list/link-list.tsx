import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbIntroProps, RbLink, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';
import { Link } from '../../lib/link';

export type RbLinkListItem = RbLink & {
	/** Icon or small picture. */
	media?: JsxRenderable;
	/** A few words about where the link leads. */
	note?: JsxRenderable;
};

export type RbLinkListProps = RbRootProps &
	Partial<RbIntroProps> & {
		/** In the order they appear. Without any, the block renders nothing. */
		links: RbLinkListItem[];
	};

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
	links,
	title,
	titleAs,
	eyebrow,
	description,
	align = 'start',
	class: className,
	...props
}: RbLinkListProps) {
	if (links.length === 0) return null;
	return (
		<section {...props} class={cx('rb-link-list', align === 'center' && 'rb-link-list--center', className)}>
			<div class="rb-link-list__inner">
				<Intro
					size="sm"
					title={title}
					titleAs={titleAs}
					eyebrow={eyebrow}
					description={description}
					align={align}
				/>
				<ul class="rb-link-list__items" role="list">
					{links.map(({ media, note, ...link }) => (
						<li class="rb-link-list__item">
							{media ? <span class="rb-link-list__media">{media}</span> : null}
							<div class="rb-link-list__text">
								<Link {...link} class={cx('rb-link-list__link', link.class)} />
								{note ? <p class="rb-link-list__note">{note}</p> : null}
							</div>
						</li>
					))}
				</ul>
			</div>
		</section>
	);
}
