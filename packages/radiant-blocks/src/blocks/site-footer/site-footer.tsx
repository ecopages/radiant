import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import { RuiHeadline } from '@ecopages/radiant-ui/headline';
import type { RbLink, RbRootProps, RbTitleLevel } from '../../lib/block-props';
import { Link } from '../../lib/link';

export type RbSiteFooterGroup = { title: JsxRenderable; links: RbLink[] };

export type RbSiteFooterProps = RbRootProps & {
	/** Name or logo. */
	brand?: JsxRenderable;
	/** Under the brand, for anything: a sentence, an address, a form. */
	aside?: JsxRenderable;
	/** Links under a title each. */
	groups?: RbSiteFooterGroup[];
	/** Level of the group titles. Default: `h2`. */
	titleAs?: RbTitleLevel;
	/** Last line, such as the copyright. */
	note?: JsxRenderable;
};

/**
 * The end of every page: groups of links, a free area and a last line.
 *
 * @cssclass rb-site-footer - Root (`<footer>`).
 * @cssclass rb-site-footer__inner - Rows of the footer.
 * @cssclass rb-site-footer__main - Brand and groups.
 * @cssclass rb-site-footer__about - Brand and free area.
 * @cssclass rb-site-footer__brand - Name or logo.
 * @cssclass rb-site-footer__groups - Columns of links.
 * @cssclass rb-site-footer__title - Title of a group.
 * @cssclass rb-site-footer__links - List of links.
 * @cssclass rb-site-footer__note - Last line.
 *
 * @cssprop --rb-site-footer-gap - Space between the parts. Default: `--space-10`.
 * @cssprop --rb-site-footer-column - Narrowest column of links. Default: `9rem`.
 */
export function RbSiteFooter({
	brand,
	aside,
	groups = [],
	titleAs = 'h2',
	note,
	class: className,
	...props
}: RbSiteFooterProps) {
	const about = brand || aside;
	return (
		<footer {...props} class={cx('rb-site-footer', className)}>
			<div class="rb-site-footer__inner">
				{about || groups.length > 0 ? (
					<div class="rb-site-footer__main">
						{about ? (
							<div class="rb-site-footer__about">
								{brand ? <div class="rb-site-footer__brand">{brand}</div> : null}
								{aside}
							</div>
						) : null}
						{groups.length > 0 ? (
							<div class="rb-site-footer__groups">
								{groups.map((group) => (
									<div>
										<RuiHeadline as={titleAs} size={false} class="rb-site-footer__title">
											{group.title}
										</RuiHeadline>
										<ul class="rb-site-footer__links" role="list">
											{group.links.map((link) => (
												<li>
													<Link {...link} />
												</li>
											))}
										</ul>
									</div>
								))}
							</div>
						) : null}
					</div>
				) : null}
				{note ? <div class="rb-site-footer__note">{note}</div> : null}
			</div>
		</footer>
	);
}
