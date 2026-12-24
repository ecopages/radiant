import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbAlign, RbIntroPartProps, RbIntroProps, RbPartProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbGalleryItemData = { media: JsxRenderable; caption?: JsxRenderable };

/** The preset: the whole block from its props. */
export type RbGalleryPresetProps = Partial<RbIntroProps> & {
	/** In the order they appear. Without any, the block renders nothing. */
	items: RbGalleryItemData[];
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbGalleryComposedProps = {
	/** `RbGalleryIntro` and `RbGalleryItems`, or anything else between them. */
	children: JsxRenderable;
	/** Side the parts line up on, those of `RbGalleryIntro` included. Default: `start`. */
	align?: RbAlign;
	items?: never;
	title?: never;
	titleAs?: never;
	eyebrow?: never;
	description?: never;
};

export type RbGalleryProps = RbRootProps & (RbGalleryPresetProps | RbGalleryComposedProps);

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
	children,
	items,
	title,
	titleAs,
	eyebrow,
	description,
	align = 'start',
	class: className,
	...props
}: RbGalleryProps) {
	if (!children && !items?.length) return null;
	return (
		<section {...props} class={cx('rb-gallery', align === 'center' && 'rb-gallery--center', className)}>
			<div class="rb-gallery__inner">
				{children ?? [
					<RbGalleryIntro
						title={title}
						titleAs={titleAs}
						eyebrow={eyebrow}
						description={description}
						align={align}
					/>,
					<RbGalleryItems>
						{items!.map(({ media, caption }) => (
							<RbGalleryItem>
								<RbGalleryMedia>{media}</RbGalleryMedia>
								{caption ? <RbGalleryCaption>{caption}</RbGalleryCaption> : null}
							</RbGalleryItem>
						))}
					</RbGalleryItems>,
				]}
			</div>
		</section>
	);
}

/** The heading over the pictures, or nothing when it has no part of one. */
export function RbGalleryIntro(props: RbIntroPartProps) {
	return <Intro {...props} />;
}

/** The grid. Holds `RbGalleryItem` parts. */
export function RbGalleryItems({ class: className, ...props }: RbPartProps<HTMLUListElement>) {
	return <ul {...props} class={cx('rb-gallery__items', className)} role="list" />;
}

/** One figure of the grid. */
export function RbGalleryItem({ class: className, ...props }: RbPartProps) {
	return (
		<li>
			<figure {...props} class={cx('rb-gallery__item', className)} />
		</li>
	);
}

export function RbGalleryMedia({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-gallery__media', className)} />;
}

export function RbGalleryCaption({ class: className, ...props }: RbPartProps) {
	return <figcaption {...props} class={cx('rb-gallery__caption', className)} />;
}
