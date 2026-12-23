import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbAlign, RbRootProps } from '../../lib/block-props';

export type RbLogo = {
	/** Whose logo it is. The text alternative of the picture, so leave that of the picture itself empty. */
	name: string;
	/** The logo: an inline SVG that uses `currentColor`, or a picture. */
	media: JsxRenderable;
	/** Width divided by height, such as `4` for a long wordmark. Evens out how large the logos look. Default: `1`. */
	ratio?: number;
	href?: string;
};

export type RbLogosProps = RbRootProps & {
	/** A few words above them, such as "Written about in". */
	label?: JsxRenderable;
	/** In the order they appear. Without any, the block renders nothing. */
	logos: RbLogo[];
	/** Side they line up on. Default: `start`. */
	align?: RbAlign;
};

/**
 * Clients, partners or press.
 *
 * @remarks Each logo gets the same area and not the same height, so a long wordmark does not look larger than a badge.
 *
 * @cssclass rb-logos - Root (`<section>`).
 * @cssclass rb-logos--center - Centered.
 * @cssclass rb-logos__inner - Label and logos.
 * @cssclass rb-logos__label - Words above the logos.
 * @cssclass rb-logos__items - Row of logos, which wraps.
 * @cssclass rb-logos__item - Logo, with its name.
 *
 * @cssprop --rb-logos-size - Side of a square logo. The others get the same area. Default: `3rem`.
 * @cssprop --rb-logos-gap - Space between logos. Default: `--space-8`.
 */
export function RbLogos({ label, logos, align = 'start', class: className, ...props }: RbLogosProps) {
	if (logos.length === 0) return null;
	return (
		<section {...props} class={cx('rb-logos', align === 'center' && 'rb-logos--center', className)}>
			<div class="rb-logos__inner">
				{label ? <p class="rb-logos__label">{label}</p> : null}
				<ul class="rb-logos__items" role="list">
					{logos.map(({ name, media, ratio = 1, href }) => {
						const size = { '--_width': Math.sqrt(ratio), '--_height': 1 / Math.sqrt(ratio) };
						return (
							<li>
								{href ? (
									<a class="rb-logos__item" href={href} aria-label={name} style={size}>
										{media}
									</a>
								) : (
									<span class="rb-logos__item" role="img" aria-label={name} style={size}>
										{media}
									</span>
								)}
							</li>
						);
					})}
				</ul>
			</div>
		</section>
	);
}
