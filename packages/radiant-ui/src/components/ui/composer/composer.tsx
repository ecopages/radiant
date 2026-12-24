import type { JsxCustomElementAttributes, JsxElementProps, JsxRenderable } from '@ecopages/jsx';
import { withDefaultAriaLabel } from '@/lib/aria';
import { RuiIconArrowUp, RuiIconStop } from '@/lib/icons';
import { cx } from '@/lib/cx';
import type { NativeTextareaProps } from '@/lib/native-element-props';
import { RuiButton, type RuiButtonControlProps } from '../button/button';
import { RuiComposer as RuiComposerElement, type RuiComposerProps } from './composer.script';

const DEFAULT_NAME = 'message';

type ComposerFormProps = {
	/** Address the form sends to before the script runs, or without it. */
	action?: string;
	/** Default: `post`. */
	method?: 'get' | 'post';
	/** Use `multipart/form-data` with a file input: without the script a form sends only the names of its files otherwise. */
	enctype?: 'application/x-www-form-urlencoded' | 'multipart/form-data' | 'text/plain';
};

/** The short way: the whole composer from its props. */
export type RuiComposerPresetProps = {
	/** Accessible name of the text field. */
	label: string;
	/** Name of the text field in the form. Default: `message`. */
	name?: string;
	placeholder?: string;
	/** Text to start with. */
	value?: string;
	/** Replaces the text field. Mark what the reader writes in with `data-composer-input`. */
	input?: JsxRenderable;
	/** Above the text field, such as the files to send. */
	attachments?: JsxRenderable;
	/** Start of the bottom row, such as buttons that add a file. */
	tools?: JsxRenderable;
	/** Name of the send button. Default: `Send`. */
	sendLabel?: string;
	/** Name of the stop button. Default: `Stop`. */
	stopLabel?: string;
	children?: never;
};

/** The composed form: the parts, written out. */
export type RuiComposerComposedProps = { [Key in Exclude<keyof RuiComposerPresetProps, 'children'>]?: never } & {
	/** `RuiComposerInput` and the other parts, or anything else between them. They go in the form. */
	children: JsxRenderable;
};

export type RuiComposerViewProps = Omit<JsxCustomElementAttributes<RuiComposerElement, RuiComposerProps>, 'children'> &
	ComposerFormProps &
	(RuiComposerPresetProps | RuiComposerComposedProps);

/**
 * Message form view: a growing text field over a row of tools and the send button. Pass `label` and the other props for
 * the whole composer, or write its parts as children.
 *
 * @remarks
 * Both ways render the form and, after it, the line for `error`, so a composed one cannot forget where a failed send is
 * said.
 *
 * The element alone shows send or stop. If the view hid one too, it would do so first, and the browser would take focus
 * off it before the element can move focus. Without the script only send shows.
 *
 * @cssclass rui-composer - Host.
 * @cssclass rui-composer__form - Bordered form.
 * @cssclass rui-composer__error - Why sending failed.
 *
 * @cssprop --rui-composer-surface - Background. Default: `--background`.
 * @cssprop --rui-composer-radius - Corner radius. Default: `--radius-container`.
 * @cssprop --rui-composer-max-height - Height at which the text field scrolls. Default: `12rem`.
 */
export function RuiComposer({
	children,
	label,
	placeholder,
	value,
	action,
	method = 'post',
	enctype,
	input,
	attachments,
	tools,
	sendLabel,
	stopLabel,
	name,
	status = 'ready',
	error,
	class: className,
	...props
}: RuiComposerViewProps) {
	return (
		<RuiComposerElement {...props} status={status} error={error} class={cx('rui-composer', className)}>
			<form class="rui-composer__form" data-ref="form" action={action} method={method} enctype={enctype}>
				{label === undefined
					? children
					: [
							attachments ? <RuiComposerAttachments>{attachments}</RuiComposerAttachments> : null,
							input ?? (
								<RuiComposerInput name={name} label={label} placeholder={placeholder} value={value} />
							),
							<RuiComposerFooter>
								<RuiComposerTools>{tools}</RuiComposerTools>
								<RuiComposerSend aria-label={sendLabel} />
								<RuiComposerStop aria-label={stopLabel} />
							</RuiComposerFooter>,
						]}
			</form>
			<p class="rui-composer__error" data-ref="error" role="alert">
				{status === 'error' ? error : null}
			</p>
		</RuiComposerElement>
	);
}

/**
 * Row above the text field, such as the files to send.
 *
 * @cssclass rui-composer__attachments - Row above the text field.
 */
export function RuiComposerAttachments({ class: className, ...props }: JsxElementProps<HTMLDivElement>) {
	return <div {...props} class={cx('rui-composer__attachments', className)} />;
}

export type RuiComposerInputProps = NativeTextareaProps & {
	/** Accessible name. */
	label: string;
	/** Name in the form. Default: `message`. */
	name?: string;
	/** Text to start with. */
	value?: string;
};

/**
 * Text field that grows. A composer has one. Stamps `[data-composer-input]`.
 *
 * @remarks For an editor of your own, write that in place of this part.
 *
 * @cssclass rui-composer__input - Text field.
 */
export function RuiComposerInput({
	label,
	name = DEFAULT_NAME,
	value,
	class: className,
	...props
}: RuiComposerInputProps) {
	return (
		<textarea
			name={name}
			rows={1}
			enterkeyhint="send"
			{...props}
			class={cx('rui-composer__input', className)}
			data-composer-input
			aria-label={label}
		>
			{value}
		</textarea>
	);
}

/**
 * Bottom row, for the tools and the buttons.
 *
 * @cssclass rui-composer__footer - Bottom row.
 */
export function RuiComposerFooter({ class: className, ...props }: JsxElementProps<HTMLDivElement>) {
	return <div {...props} class={cx('rui-composer__footer', className)} />;
}

/**
 * Start of the bottom row, such as buttons that add a file. It takes the space the buttons after it leave.
 *
 * @cssclass rui-composer__tools - Start of the bottom row.
 */
export function RuiComposerTools({ class: className, ...props }: JsxElementProps<HTMLDivElement>) {
	return <div {...props} class={cx('rui-composer__tools', className)} />;
}

/** Children replace the icon. */
export type RuiComposerButtonProps = RuiButtonControlProps & {
	/** Each button has its own. */
	type?: never;
};

/**
 * Send button. Stamps `[data-ref="send"]`.
 *
 * @remarks
 * It stays and is held back while the last message is on its way, or gives its place to `RuiComposerStop` when there is
 * one. Place both and let the element swap them: replacing one with the other yourself drops focus.
 *
 * @cssclass rui-composer__send - Send button; `aria-disabled` while a send is held back, `data-busy` while sending.
 */
export function RuiComposerSend({ aria, children, class: className, ...props }: RuiComposerButtonProps) {
	return (
		<RuiButton
			size="sm"
			square
			{...props}
			aria={withDefaultAriaLabel(aria, 'Send')}
			type="submit"
			class={cx('rui-composer__send', className)}
			data-ref="send"
		>
			{children ?? <RuiIconArrowUp />}
		</RuiButton>
	);
}

/**
 * Stop button, shown while a message is sent and its reply streams. Stamps `[data-ref="stop"]`.
 *
 * @remarks Leave it out in an app that cannot cancel.
 *
 * @cssclass rui-composer__stop - Stop button; `data-busy` while sending.
 */
export function RuiComposerStop({ aria, children, class: className, ...props }: RuiComposerButtonProps) {
	return (
		<RuiButton
			size="sm"
			square
			{...props}
			aria={withDefaultAriaLabel(aria, 'Stop')}
			type="button"
			class={cx('rui-composer__stop', className)}
			data-ref="stop"
		>
			{children ?? <RuiIconStop />}
		</RuiButton>
	);
}
