import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbAlign, RbPartProps, RbRootProps } from '../../lib/block-props';

/** The preset: the whole block from its props. */
export type RbNoticePresetProps = {
	/** One sentence. */
	text: JsxRenderable;
	/** A link that says more. */
	action?: JsxRenderable;
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbNoticeComposedProps = {
	/** `RbNoticeText` and `RbNoticeAction`, or anything else between them. */
	children: JsxRenderable;
	text?: never;
	action?: never;
};

export type RbNoticeProps = RbRootProps &
	(RbNoticePresetProps | RbNoticeComposedProps) & {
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
	children,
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
				{children ?? [
					<RbNoticeText>{text}</RbNoticeText>,
					action ? <RbNoticeAction>{action}</RbNoticeAction> : null,
				]}
			</div>
		</section>
	);
}

/** The sentence. */
export function RbNoticeText({ class: className, ...props }: RbPartProps<HTMLParagraphElement>) {
	return <p {...props} class={cx('rb-notice__text', className)} />;
}

/** A link that says more. */
export function RbNoticeAction({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-notice__action', className)} />;
}
