import type { JsxElementProps } from '@ecopages/jsx';
import { cx } from '@/lib/cx';

export type RuiSkeletonShape = 'text' | 'block' | 'circle';

export type RuiSkeletonProps = Omit<JsxElementProps<HTMLSpanElement>, 'children'> & {
	/** `text` is as tall as a line of the surrounding text, `block` fills its box, `circle` is round. Default: `text`. */
	shape?: RuiSkeletonShape;
	/** Number of text lines; the last of several is shorter. Default: `1`. */
	lines?: number;
};

/**
 * Placeholder in the shape of content that is still loading.
 *
 * @remarks
 * Hidden from assistive technology. Put `aria-busy="true"` on the region that is loading, and let that region or a
 * `RuiSpinner` say so. Size a `block` or `circle` with `class` or `style` to match what replaces it, so the page does
 * not move. The pulse stops under `prefers-reduced-motion`.
 *
 * @cssclass rui-skeleton - Placeholder root.
 * @cssclass rui-skeleton--text - Lines of text.
 * @cssclass rui-skeleton--block - Rectangle.
 * @cssclass rui-skeleton--circle - Circle.
 * @cssclass rui-skeleton__line - One line of `text`.
 *
 * @cssprop --rui-skeleton-color - Fill. Default: a 12% tint of `--on-background`.
 * @cssprop --rui-skeleton-radius - Corner radius of lines and blocks. Default: `--radius-control`.
 */
export function RuiSkeleton({ shape = 'text', lines = 1, class: className, ...props }: RuiSkeletonProps) {
	return (
		<span {...props} aria-hidden="true" class={cx('rui-skeleton', `rui-skeleton--${shape}`, className)}>
			{shape === 'text' ? Array.from({ length: lines }, () => <span class="rui-skeleton__line" />) : null}
		</span>
	);
}
