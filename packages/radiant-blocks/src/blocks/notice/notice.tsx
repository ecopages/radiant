import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbAlign, RbRootProps } from '../../lib/block-props';

export type RbNoticeProps = RbRootProps & {
	/** One sentence. */
	text: JsxRenderable;
	/** A link that says more. */
	action?: JsxRenderable;
	/** `bar` runs edge to edge above a page, `inset` is a rounded box in it. Default: `bar`. */
	arrangement?: 'bar' | 'inset';
	/** Side the text lines up on. Default: `start`. */
	align?: RbAlign;
};

/**
 * A sentence and a link, above the page or in it.
 *
 * @remarks It is content, not an alert: a screen reader meets it in reading order. Give it an `aria-label` to make it a landmark.
 *
 * @cssclass rb-notice - Root (`<section>`).
 * @cssclass rb-notice--inset - Rounded box.
 * @cssclass rb-notice--center - Centered text.
 * @cssclass rb-notice__inner - Row of text and link, which wraps.
 * @cssclass rb-notice__text - Sentence.
 * @cssclass rb-notice__action - Link.
 *
 * @cssprop --rb-notice-surface - Background. Default: `--primary-container`.
 * @cssprop --rb-notice-on-surface - Text. Default: `--on-primary-container`.
 */
export function RbNotice({
	text,
	action,
	arrangement = 'bar',
	align = 'start',
	class: className,
	...props
}: RbNoticeProps) {
	return (
		<section
			{...props}
			class={cx(
				'rb-notice',
				arrangement === 'inset' && 'rb-notice--inset',
				align === 'center' && 'rb-notice--center',
				className,
			)}
		>
			<div class="rb-notice__inner">
				<p class="rb-notice__text">{text}</p>
				{action ? <div class="rb-notice__action">{action}</div> : null}
			</div>
		</section>
	);
}
