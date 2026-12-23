import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbLink, RbRootProps } from '../../lib/block-props';
import { Link } from '../../lib/link';

export type RbSiteHeaderProps = RbRootProps & {
	/** Name or logo, usually a link to the first page. */
	brand: JsxRenderable;
	links?: RbLink[];
	/** Accessible name of the links, such as "Main". */
	linksLabel?: string;
	/** End of the row, such as a search or a sign-in button. */
	actions?: JsxRenderable;
};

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
				<div class="rb-site-header__brand">{brand}</div>
				{links.length > 0 ? (
					<nav class="rb-site-header__nav" aria-label={linksLabel}>
						<ul class="rb-site-header__links" role="list">
							{links.map((link) => (
								<li>
									<Link {...link} class={cx('rb-site-header__link', link.class)} />
								</li>
							))}
						</ul>
					</nav>
				) : null}
				{actions ? <div class="rb-site-header__actions">{actions}</div> : null}
			</div>
		</header>
	);
}
