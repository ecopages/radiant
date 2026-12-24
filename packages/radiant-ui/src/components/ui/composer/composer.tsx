import type { JsxCustomElementAttributes, JsxRenderable } from '@ecopages/jsx';
import { RuiIconArrowUp, RuiIconStop } from '@/lib/icons';
import { cx } from '@/lib/cx';
import { RuiButton } from '../button/button';
import { RuiComposer as RuiComposerElement, type RuiComposerProps } from './composer.script';

export type RuiComposerViewProps = JsxCustomElementAttributes<
	RuiComposerElement,
	RuiComposerProps & {
		/** Accessible name of the text field. */
		label: string;
		placeholder?: string;
		/** Text to start with. */
		value?: string;
		/** Address the form sends to before the script runs, or without it. */
		action?: string;
		/** Default: `post`. */
		method?: 'get' | 'post';
		/** Replaces the text field. Mark what the reader writes in with `data-composer-field`. */
		field?: JsxRenderable;
		/** Above the text field, such as the files to send. */
		attachments?: JsxRenderable;
		/** Start of the bottom row, such as buttons that add a file. */
		tools?: JsxRenderable;
		/** Name of the send button. Default: `Send`. */
		sendLabel?: string;
		/** Name of the stop button. Default: `Stop`. */
		stopLabel?: string;
	}
>;

/**
 * Message form view: a growing text field over a row of tools and the send button.
 *
 * @remarks
 * The element alone shows send or stop. If the view hid one too, it would do so first, and the browser would take focus
 * off it before the element can move focus. Without the script only send shows.
 *
 * @cssclass rui-composer - Host.
 * @cssclass rui-composer__form - Bordered form.
 * @cssclass rui-composer__attachments - Row above the text field.
 * @cssclass rui-composer__field - Text field.
 * @cssclass rui-composer__bar - Bottom row.
 * @cssclass rui-composer__tools - Start of the bottom row.
 * @cssclass rui-composer__send - Send button; `aria-disabled` while a send is held back.
 * @cssclass rui-composer__stop - Stop button; `data-busy` while sending.
 * @cssclass rui-composer__error - Why sending failed.
 *
 * @cssprop --rui-composer-surface - Background. Default: `--background`.
 * @cssprop --rui-composer-radius - Corner radius. Default: `--radius-container`.
 * @cssprop --rui-composer-max-height - Height at which the text field scrolls. Default: `12rem`.
 */
export function RuiComposer({
	label,
	placeholder,
	value,
	action,
	method = 'post',
	field,
	attachments,
	tools,
	sendLabel = 'Send',
	stopLabel = 'Stop',
	name = 'message',
	status = 'ready',
	error,
	class: className,
	...props
}: RuiComposerViewProps) {
	return (
		<RuiComposerElement {...props} name={name} status={status} error={error} class={cx('rui-composer', className)}>
			<form class="rui-composer__form" data-ref="form" action={action} method={method}>
				{attachments ? <div class="rui-composer__attachments">{attachments}</div> : null}
				{field ?? <RuiComposerField name={name} label={label} placeholder={placeholder} value={value} />}
				<div class="rui-composer__bar">
					<div class="rui-composer__tools">{tools}</div>
					<RuiButton
						type="submit"
						size="sm"
						square
						class="rui-composer__send"
						data-ref="send"
						aria-label={sendLabel}
					>
						<RuiIconArrowUp />
					</RuiButton>
					<RuiButton size="sm" square class="rui-composer__stop" data-ref="stop" aria-label={stopLabel}>
						<RuiIconStop />
					</RuiButton>
				</div>
			</form>
			<p class="rui-composer__error" data-ref="error" role="alert">
				{status === 'error' ? error : null}
			</p>
		</RuiComposerElement>
	);
}

type ComposerFieldProps = {
	placeholder?: string;
	name: string;
	label: string;
	value?: string;
};

function RuiComposerField({ name, label, placeholder, value }: ComposerFieldProps) {
	return (
		<textarea
			class="rui-composer__field"
			data-composer-field
			name={name}
			aria-label={label}
			placeholder={placeholder}
			rows={1}
			enterkeyhint="send"
		>
			{value}
		</textarea>
	);
}
