import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbAlign, RbPartProps, RbRootProps } from '../../lib/block-props';

export type RbLogoData = {
	/** Whose logo it is. The text alternative of the picture, so leave that of the picture itself empty. */
	name: string;
	/** The logo: an inline SVG that uses `currentColor`, or a picture. */
	media: JsxRenderable;
	/** Width divided by height, such as `4` for a long wordmark. Evens out how large the logos look. Default: `1`. */
	ratio?: number;
	href?: string;
};

/** The preset: the whole block from its props. */
export type RbLogosPresetProps = {
	/** A few words above them, such as "Written about in". */
	label?: JsxRenderable;
	/** In the order they appear. Without any, the block renders nothing. */
	logos: RbLogoData[];
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbLogosComposedProps = {
	/** `RbLogosLabel` and `RbLogosItems`, or anything else between them. */
	children: JsxRenderable;
	label?: never;
	logos?: never;
};

export type RbLogosProps = RbRootProps &
	(RbLogosPresetProps | RbLogosComposedProps) & {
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
export function RbLogos({ children, label, logos, align = 'start', class: className, ...props }: RbLogosProps) {
	if (!children && !logos?.length) return null;
	return (
		<section {...props} class={cx('rb-logos', align === 'center' && 'rb-logos--center', className)}>
			<div class="rb-logos__inner">
				{children ?? [
					label ? <RbLogosLabel>{label}</RbLogosLabel> : null,
					<RbLogosItems>
						{logos!.map(({ name, media, ratio, href }) => (
							<RbLogo name={name} ratio={ratio} href={href}>
								{media}
							</RbLogo>
						))}
					</RbLogosItems>,
				]}
			</div>
		</section>
	);
}

/** A few words above the logos. */
export function RbLogosLabel({ class: className, ...props }: RbPartProps<HTMLParagraphElement>) {
	return <p {...props} class={cx('rb-logos__label', className)} />;
}

/** The row of logos, which wraps. Holds `RbLogo` parts. */
export function RbLogosItems({ class: className, ...props }: RbPartProps<HTMLUListElement>) {
	return <ul {...props} class={cx('rb-logos__items', className)} role="list" />;
}

/** One logo, a link with `href`. Its content is the picture. Other props go to the logo, inside its list item. */
export function RbLogo({
	name,
	ratio = 1,
	href,
	class: className,
	children,
	...props
}: Omit<RbPartProps<HTMLAnchorElement>, 'style'> &
	Pick<RbLogoData, 'name' | 'ratio' | 'href'> & { children: JsxRenderable }) {
	const size = { '--_width': Math.sqrt(ratio), '--_height': 1 / Math.sqrt(ratio) };
	return (
		<li>
			{href ? (
				<a {...props} class={cx('rb-logos__item', className)} href={href} aria-label={name} style={size}>
					{children}
				</a>
			) : (
				<span
					{...(props as RbPartProps<HTMLSpanElement>)}
					class={cx('rb-logos__item', className)}
					role="img"
					aria-label={name}
					style={size}
				>
					{children}
				</span>
			)}
		</li>
	);
}
