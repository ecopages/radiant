import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import { RuiHeadline } from '@ecopages/radiant-ui/headline';
import type { RbLink, RbPartProps, RbRootProps, RbTitleLevel } from '../../lib/block-props';
import { Link } from '../../lib/link';

export type RbSiteFooterGroupData = { title: JsxRenderable; links: RbLink[] };

/** The preset: the whole block from its props. */
export type RbSiteFooterPresetProps = {
	/** Name or logo. */
	brand?: JsxRenderable;
	/** Under the brand, for anything: a sentence, an address, a form. */
	aside?: JsxRenderable;
	/** Links under a title each. */
	groups?: RbSiteFooterGroupData[];
	/** Level of the group titles. Default: `h2`. */
	titleAs?: RbTitleLevel;
	/** Last line, such as the copyright. */
	note?: JsxRenderable;
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbSiteFooterComposedProps = {
	/** `RbSiteFooterMain` and `RbSiteFooterNote`, or anything else between them. */
	children: JsxRenderable;
	brand?: never;
	aside?: never;
	groups?: never;
	titleAs?: never;
	note?: never;
};

export type RbSiteFooterProps = RbRootProps & (RbSiteFooterPresetProps | RbSiteFooterComposedProps);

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
	children,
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
				{children ?? [
					about || groups.length > 0 ? (
						<RbSiteFooterMain>
							{about ? (
								<RbSiteFooterAbout>
									{brand ? <RbSiteFooterBrand>{brand}</RbSiteFooterBrand> : null}
									{aside}
								</RbSiteFooterAbout>
							) : null}
							{groups.length > 0 ? (
								<RbSiteFooterGroups>
									{groups.map((group) => (
										<RbSiteFooterGroup>
											<RbSiteFooterTitle as={titleAs}>{group.title}</RbSiteFooterTitle>
											<RbSiteFooterLinks>
												{group.links.map((link) => (
													<RbSiteFooterLink {...link} />
												))}
											</RbSiteFooterLinks>
										</RbSiteFooterGroup>
									))}
								</RbSiteFooterGroups>
							) : null}
						</RbSiteFooterMain>
					) : null,
					note ? <RbSiteFooterNote>{note}</RbSiteFooterNote> : null,
				]}
			</div>
		</footer>
	);
}

/** The row of brand and groups. */
export function RbSiteFooterMain({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-site-footer__main', className)} />;
}

/** The brand and what is under it. */
export function RbSiteFooterAbout({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-site-footer__about', className)} />;
}

/** A name or a logo. */
export function RbSiteFooterBrand({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-site-footer__brand', className)} />;
}

/** The columns of links. Holds `RbSiteFooterGroup` parts. */
export function RbSiteFooterGroups({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-site-footer__groups', className)} />;
}

/** One column: a title and its links. */
export function RbSiteFooterGroup(props: RbPartProps<HTMLDivElement>) {
	return <div {...props} />;
}

export function RbSiteFooterTitle({
	as = 'h2',
	class: className,
	...props
}: RbPartProps<HTMLHeadingElement> & { as?: RbTitleLevel }) {
	return <RuiHeadline {...props} as={as} size={false} class={cx('rb-site-footer__title', className)} />;
}

/** A list of links. Holds `RbSiteFooterLink` parts. */
export function RbSiteFooterLinks({ class: className, ...props }: RbPartProps<HTMLUListElement>) {
	return <ul {...props} class={cx('rb-site-footer__links', className)} role="list" />;
}

export function RbSiteFooterLink(link: RbLink) {
	return (
		<li>
			<Link {...link} />
		</li>
	);
}

/** The last line. */
export function RbSiteFooterNote({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-site-footer__note', className)} />;
}
