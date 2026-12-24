import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbLink, RbPartProps, RbRootProps } from '../../lib/block-props';
import { Link } from '../../lib/link';

/** The preset: the whole block from its props. */
export type RbSiteHeaderPresetProps = {
	/** Name or logo, usually a link to the first page. */
	brand: JsxRenderable;
	links?: RbLink[];
	/** Accessible name of the links, such as "Main". */
	linksLabel?: string;
	/** End of the row, such as a search or a sign-in button. */
	actions?: JsxRenderable;
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbSiteHeaderComposedProps = {
	/** `RbSiteHeaderBrand`, `RbSiteHeaderNav` and `RbSiteHeaderActions`, or anything else between them. */
	children: JsxRenderable;
	brand?: never;
	links?: never;
	linksLabel?: never;
	actions?: never;
};

export type RbSiteHeaderProps = RbRootProps & (RbSiteHeaderPresetProps | RbSiteHeaderComposedProps);

/**
 * The top of every page: who it belongs to, and where to go.
 *
 * @remarks On a narrow screen the links move to their own row and wrap. There is no menu to open.
 *
 * @cssclass rb-site-header - Root (`<header>`).
 * @cssclass rb-site-header__inner - Row, which wraps.
 * @cssclass rb-site-header__brand - Name or logo.
 * @cssclass rb-site-header__nav - Links (`<nav>`).
 * @cssclass rb-site-header__links - List of links.
 * @cssclass rb-site-header__link - Link; `aria-current="page"` for the page the reader is on.
 * @cssclass rb-site-header__actions - End of the row.
 *
 * @cssprop --rb-site-header-gap - Space between the parts. Default: `--space-6`.
 */
export function RbSiteHeader({
	children,
	brand,
	links = [],
	linksLabel,
	actions,
	class: className,
	...props
}: RbSiteHeaderProps) {
	return (
		<header {...props} class={cx('rb-site-header', className)}>
			<div class="rb-site-header__inner">
				{children ?? [
					<RbSiteHeaderBrand>{brand}</RbSiteHeaderBrand>,
					links.length > 0 ? (
						<RbSiteHeaderNav aria-label={linksLabel}>
							<RbSiteHeaderLinks>
								{links.map((link) => (
									<RbSiteHeaderLink {...link} />
								))}
							</RbSiteHeaderLinks>
						</RbSiteHeaderNav>
					) : null,
					actions ? <RbSiteHeaderActions>{actions}</RbSiteHeaderActions> : null,
				]}
			</div>
		</header>
	);
}

/** A name or a logo. */
export function RbSiteHeaderBrand({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-site-header__brand', className)} />;
}

/** The navigation. Name it with `aria-label`. */
export function RbSiteHeaderNav({ class: className, ...props }: RbPartProps) {
	return <nav {...props} class={cx('rb-site-header__nav', className)} />;
}

/** The list of links. Holds `RbSiteHeaderLink` parts. */
export function RbSiteHeaderLinks({ class: className, ...props }: RbPartProps<HTMLUListElement>) {
	return <ul {...props} class={cx('rb-site-header__links', className)} role="list" />;
}

export function RbSiteHeaderLink(link: RbLink) {
	return (
		<li>
			<Link {...link} class={cx('rb-site-header__link', link.class)} />
		</li>
	);
}

/** The end of the row. */
export function RbSiteHeaderActions({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-site-header__actions', className)} />;
}
