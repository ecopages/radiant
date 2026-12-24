import type { JsxElementProps, JsxRenderable } from '@ecopages/jsx';
import { withDefaultAriaLabel } from '@/lib/aria';
import { coalesceDefined } from '@/lib/coalesce-defined';
import { cx } from '@/lib/cx';

export type RuiAvatarSize = 'sm' | 'md' | 'lg';

export type RuiAvatarProps = JsxElementProps<HTMLSpanElement> & {
	/** Image URL. While it loads, and when it fails, the fallback shows. */
	src?: string;
	/**
	 * Your own `img` or `picture` in place of `src`, for `srcset`, dimensions or an image component.
	 *
	 * @remarks Give the image an empty `alt`: the avatar is named by its own `alt`, and a broken image with text would
	 * cover the fallback.
	 */
	image?: JsxRenderable;
	/** Accessible name of the avatar; leave it empty when the name is written beside it. Also used to derive initials when `fallback` is omitted. */
	alt?: string;
	/** Explicit fallback initials / text when there is no image. */
	fallback?: string;
	size?: RuiAvatarSize;
};

function initialsFrom(label: string): string {
	const parts = label.trim().split(/\s+/).filter(Boolean);
	if (parts.length === 0) return '?';
	if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
	return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

function renderImage(src: string | undefined, image: JsxRenderable): JsxRenderable {
	if (src) return <img class="rui-avatar__image" src={src} alt="" />;
	return image ? <span class="rui-avatar__image">{image}</span> : null;
}

/**
 * Image of a person or entity, over initials that show when there is no image.
 *
 * @remarks The fallback is always rendered and the image covers it, so a load that fails shows the fallback without a
 * script; Safari draws its small broken-image icon on top. An image with transparent areas shows the fallback too: pass
 * `fallback=""` for one. The root is one `role="img"` named by
 * `alt`. Override `--rui-avatar-size`, `--rui-avatar-radius`, and `--rui-avatar-surface` on `.rui-avatar`. Size
 * modifiers set `--rui-avatar-size` (`sm` `--space-8`, `md` `--space-10`, `lg` `--space-12`).
 *
 * @cssclass rui-avatar - Avatar root; `role="img"` when it has a name or no image.
 * @cssclass rui-avatar--sm - Small size.
 * @cssclass rui-avatar--md - Default size.
 * @cssclass rui-avatar--lg - Large size.
 * @cssclass rui-avatar__image - The `<img>` of `src`, or the wrapper of `image`; covers the fallback.
 * @cssclass rui-avatar__fallback - Initials / text fallback.
 */
export function RuiAvatar({
	src,
	image,
	alt = '',
	fallback,
	size = 'md',
	class: className,
	children,
	role,
	aria,
	...props
}: RuiAvatarProps) {
	const hasImage = Boolean(src || image);
	const name = alt || (hasImage ? undefined : fallback);
	const label = fallback ?? (alt ? initialsFrom(alt) : '?');

	return (
		<span
			{...props}
			aria={withDefaultAriaLabel(aria, name)}
			class={cx('rui-avatar', `rui-avatar--${size}`, className)}
			role={coalesceDefined(role, name || !hasImage ? 'img' : undefined)}
		>
			<span class="rui-avatar__fallback" aria-hidden={name || hasImage ? 'true' : undefined}>
				{children ?? label}
			</span>
			{renderImage(src, image)}
		</span>
	);
}
