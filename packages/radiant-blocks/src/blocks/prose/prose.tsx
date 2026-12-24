import type { JsxElementProps } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';

export type RbProseProps = JsxElementProps<HTMLDivElement>;

/**
 * The element formatted text sits in, such as rendered Markdown. It styles plain HTML elements inside it.
 *
 * @cssclass rb-prose - Root (`<div>`).
 *
 * @cssprop --rb-prose-measure - Widest text. Pictures, tables and code can be wider. Default: `42rem`.
 * @cssprop --rb-prose-space - Space between paragraphs. Default: `1.25em`.
 */
export function RbProse({ children, class: className, ...props }: RbProseProps) {
	return (
		<div {...props} class={cx('rb-prose', className)}>
			{children}
		</div>
	);
}
