import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbAlign, RbRootProps } from '../../lib/block-props';

export type RbFigureProps = RbRootProps & {
	/** A picture, a video, a chart or a piece of code. */
	media: JsxRenderable;
	caption?: JsxRenderable;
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
export function RbFigure({ media, caption, align = 'start', class: className, ...props }: RbFigureProps) {
	return (
		<figure {...props} class={cx('rb-figure', align === 'center' && 'rb-figure--center', className)}>
			<div class="rb-figure__media">{media}</div>
			{caption ? <figcaption class="rb-figure__caption">{caption}</figcaption> : null}
		</figure>
	);
}
