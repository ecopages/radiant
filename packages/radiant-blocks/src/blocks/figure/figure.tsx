import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbAlign, RbPartProps, RbRootProps } from '../../lib/block-props';

/** The preset: the whole block from its props. */
export type RbFigurePresetProps = {
	/** A picture, a video, a chart or a piece of code. */
	media: JsxRenderable;
	caption?: JsxRenderable;
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbFigureComposedProps = {
	/** `RbFigureMedia` and `RbFigureCaption`. */
	children: JsxRenderable;
	media?: never;
	caption?: never;
};

export type RbFigureProps = RbRootProps &
	(RbFigurePresetProps | RbFigureComposedProps) & {
		/** Side the caption lines up on. Default: `start`. */
		align?: RbAlign;
	};

/**
 * One picture, with a caption.
 *
 * @cssclass rb-figure - Root (`<figure>`).
 * @cssclass rb-figure--center - Centered caption.
 * @cssclass rb-figure__media - Picture.
 * @cssclass rb-figure__caption - Caption.
 *
 * @cssprop --rb-figure-radius - Corner radius of the picture. Default: `--radius-container`.
 */
export function RbFigure({ children, media, caption, align = 'start', class: className, ...props }: RbFigureProps) {
	return (
		<figure {...props} class={cx('rb-figure', align === 'center' && 'rb-figure--center', className)}>
			{children ?? [
				<RbFigureMedia>{media}</RbFigureMedia>,
				caption ? <RbFigureCaption>{caption}</RbFigureCaption> : null,
			]}
		</figure>
	);
}

/** The picture, or whatever the figure shows. */
export function RbFigureMedia({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-figure__media', className)} />;
}

export function RbFigureCaption({ class: className, ...props }: RbPartProps) {
	return <figcaption {...props} class={cx('rb-figure__caption', className)} />;
}
