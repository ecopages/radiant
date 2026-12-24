import type { JsxRenderable } from '@ecopages/jsx';
import { RuiCard } from '@ecopages/radiant-ui/card';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbAlign, RbIntroPartProps, RbIntroProps, RbPartProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbInviteTone = 'plain' | 'filled' | 'primary';

/** The preset: the whole block from its props. */
export type RbInvitePresetProps = RbIntroProps & {
	/** Links, buttons or a form. */
	action?: JsxRenderable;
	/** A line under the action, such as how often you write. */
	note?: JsxRenderable;
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbInviteComposedProps = {
	/** `RbInviteIntro`, `RbInviteAction` and `RbInviteNote`, or anything else between them. */
	children: JsxRenderable;
	/** Side the parts line up on, those of `RbInviteIntro` included. Default: `start`. */
	align?: RbAlign;
	title?: never;
	titleAs?: never;
	eyebrow?: never;
	description?: never;
	action?: never;
	note?: never;
};

export type RbInviteProps = RbRootProps &
	(RbInvitePresetProps | RbInviteComposedProps) & {
		/** Surface it sits on. Default: `filled`. */
		tone?: RbInviteTone;
	};

/**
 * An invitation: to write, to subscribe, or to start.
 *
 * @cssclass rb-invite - Root (`<section>`).
 * @cssclass rb-invite--plain - Without a surface.
 * @cssclass rb-invite--filled - On a quiet surface.
 * @cssclass rb-invite--primary - On the primary container color.
 * @cssclass rb-invite--center - Centered text and action.
 * @cssclass rb-invite__inner - Surface, a filled `RuiCard` unless the tone is plain.
 * @cssclass rb-invite__action - Links, buttons or a form.
 * @cssclass rb-invite__note - Line under the action.
 *
 * @cssprop --rb-invite-padding - Space inside the surface. Default: grows with the block, from `1.5rem` to `4rem`.
 * @cssprop --rb-invite-radius - Corner radius. Default: `--radius-container`.
 */
export function RbInvite({
	children,
	title,
	titleAs,
	eyebrow,
	description,
	align = 'start',
	action,
	note,
	tone = 'filled',
	class: className,
	...props
}: RbInviteProps) {
	const content = children ?? [
		<RbInviteIntro title={title} titleAs={titleAs} eyebrow={eyebrow} description={description} align={align} />,
		action ? <RbInviteAction>{action}</RbInviteAction> : null,
		note ? <RbInviteNote>{note}</RbInviteNote> : null,
	];
	return (
		<section
			{...props}
			class={cx('rb-invite', `rb-invite--${tone}`, align === 'center' && 'rb-invite--center', className)}
		>
			{tone === 'plain' ? (
				<div class="rb-invite__inner">{content}</div>
			) : (
				<RuiCard variant="filled" class="rb-invite__inner">
					{content}
				</RuiCard>
			)}
		</section>
	);
}

/** Title, eyebrow and description. */
export function RbInviteIntro(props: RbIntroPartProps) {
	return <Intro {...props} />;
}

/** Links, buttons or a form. */
export function RbInviteAction({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-invite__action', className)} />;
}

/** A line under the action. */
export function RbInviteNote({ class: className, ...props }: RbPartProps<HTMLParagraphElement>) {
	return <p {...props} class={cx('rb-invite__note', className)} />;
}
