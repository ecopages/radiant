import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbIntroProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbGalleryItem = { media: JsxRenderable; caption?: JsxRenderable };

export type RbGalleryProps = RbRootProps &
	Partial<RbIntroProps> & {
		/** In the order they appear. Without any, the block renders nothing. */
		items: RbGalleryItem[];
	};

/**
 * Several pictures in a grid. All of them have one shape, and each is cropped to fill it.
 *
 * @cssclass rb-gallery - Root (`<section>`).
 * @cssclass rb-gallery--center - Centered heading and captions.
 * @cssclass rb-gallery__inner - Heading and grid.
 * @cssclass rb-gallery__items - Grid.
 * @cssclass rb-gallery__item - Picture and caption (`<figure>`).
 * @cssclass rb-gallery__media - Picture.
 * @cssclass rb-gallery__caption - Caption.
 *
 * @cssprop --rb-gallery-gap - Space between pictures. Default: `--space-4`.
 * @cssprop --rb-gallery-column - Narrowest picture. Default: `14rem`.
 * @cssprop --rb-gallery-ratio - Shape of the pictures. Default: `4 / 3`.
 */
export function RbGallery({
	items,
	title,
	titleAs,
	eyebrow,
	description,
	align = 'start',
	class: className,
	...props
}: RbGalleryProps) {
	if (items.length === 0) return null;
	return (
		<section {...props} class={cx('rb-gallery', align === 'center' && 'rb-gallery--center', className)}>
			<div class="rb-gallery__inner">
				<Intro title={title} titleAs={titleAs} eyebrow={eyebrow} description={description} align={align} />
				<ul class="rb-gallery__items" role="list">
					{items.map(({ media, caption }) => (
						<li>
							<figure class="rb-gallery__item">
								<div class="rb-gallery__media">{media}</div>
								{caption ? <figcaption class="rb-gallery__caption">{caption}</figcaption> : null}
							</figure>
						</li>
					))}
				</ul>
			</div>
		</section>
	);
}
