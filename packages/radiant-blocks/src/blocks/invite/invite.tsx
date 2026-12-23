import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbIntroProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbInviteTone = 'plain' | 'filled' | 'primary';

export type RbInviteProps = RbRootProps &
	RbIntroProps & {
		/** Links, buttons or a form. */
		action?: JsxRenderable;
		/** A line under the action, such as how often you write. */
		note?: JsxRenderable;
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
 * @cssclass rb-invite__inner - Surface.
 * @cssclass rb-invite__action - Links, buttons or a form.
 * @cssclass rb-invite__note - Line under the action.
 *
 * @cssprop --rb-invite-padding - Space inside the surface. Default: grows with the block, from `1.5rem` to `4rem`.
 * @cssprop --rb-invite-radius - Corner radius. Default: `--radius-container`.
 */
export function RbInvite({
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
	return (
		<section
			{...props}
			class={cx('rb-invite', `rb-invite--${tone}`, align === 'center' && 'rb-invite--center', className)}
		>
			<div class="rb-invite__inner">
				<Intro title={title} titleAs={titleAs} eyebrow={eyebrow} description={description} align={align} />
				{action ? <div class="rb-invite__action">{action}</div> : null}
				{note ? <p class="rb-invite__note">{note}</p> : null}
			</div>
		</section>
	);
}
