import type { JsxElementProps, JsxRenderable } from '@ecopages/jsx';
import { cx } from '@/lib/cx';

export type RuiMessageProps = JsxElementProps<HTMLLIElement> & {
	/** Written by the reader. It sits at the end of the row, and `RuiConversation` does not read it out. */
	own?: boolean;
	/** Still being written. Marks it busy, so it is read out once it is complete. */
	streaming?: boolean;
};

/**
 * One message of a conversation. Place it in `RuiConversation`, or in any list.
 *
 * @cssclass rui-message - Row (`<li>`); `data-own` for the reader's own, `aria-busy` while it streams.
 *
 * @cssprop --rui-message-gap - Space between the picture and the content. Default: `--space-3`.
 * @cssprop --rui-message-max-width - Widest content. Default: `min(100%, 44rem)`.
 */
export function RuiMessage({ own, streaming, children, class: className, ...props }: RuiMessageProps) {
	return (
		<li
			{...props}
			class={cx('rui-message', className)}
			data-own={own ? '' : undefined}
			aria-busy={streaming ? 'true' : undefined}
		>
			{children}
		</li>
	);
}

/**
 * Picture beside the message, such as an avatar.
 *
 * @cssclass rui-message__media - Picture.
 */
export function RuiMessageMedia({ children, class: className, ...props }: JsxElementProps<HTMLDivElement>) {
	return (
		<div {...props} class={cx('rui-message__media', className)}>
			{children}
		</div>
	);
}

/**
 * Column of the message's header, bubble, attachments and actions.
 *
 * @cssclass rui-message__content - Column.
 */
export function RuiMessageContent({ children, class: className, ...props }: JsxElementProps<HTMLDivElement>) {
	return (
		<div {...props} class={cx('rui-message__content', className)}>
			{children}
		</div>
	);
}

/**
 * Who wrote the message, and when.
 *
 * @cssclass rui-message__header - Row of author and time.
 */
export function RuiMessageHeader({ children, class: className, ...props }: JsxElementProps<HTMLDivElement>) {
	return (
		<div {...props} class={cx('rui-message__header', className)}>
			{children}
		</div>
	);
}

export type RuiMessageBubbleVariant = 'filled' | 'plain';

export type RuiMessageBubbleProps = JsxElementProps<HTMLDivElement> & {
	/** `plain` has no surface, for a long answer that reads as a page. Default: `filled`. */
	variant?: RuiMessageBubbleVariant;
};

/**
 * What the message says. `RuiConversation` reads this part out.
 *
 * @cssclass rui-message__bubble - Text of the message.
 * @cssclass rui-message__bubble--filled - On a surface.
 * @cssclass rui-message__bubble--plain - Without a surface.
 *
 * @cssprop --rui-message-surface - Background. Default: `--surface-container`, or `--primary-container` for an own one.
 * @cssprop --rui-message-on-surface - Text. Default: `--on-surface`, or `--on-primary-container` for an own one.
 * @cssprop --rui-message-radius - Corner radius. Default: `--radius-container`.
 */
export function RuiMessageBubble({ variant = 'filled', children, class: className, ...props }: RuiMessageBubbleProps) {
	return (
		<div
			{...props}
			class={cx('rui-message__bubble', `rui-message__bubble--${variant}`, className)}
			data-message-text
		>
			{children}
		</div>
	);
}

/**
 * Buttons for the message, such as copy or try again.
 *
 * @cssclass rui-message__actions - Row of buttons.
 */
export function RuiMessageActions({ children, class: className, ...props }: JsxElementProps<HTMLDivElement>) {
	return (
		<div {...props} class={cx('rui-message__actions', className)}>
			{children}
		</div>
	);
}

export type RuiMessageAttachmentProps = Omit<JsxElementProps<HTMLDivElement>, 'children'> & {
	/** File name. */
	name: string;
	/** A second line, such as the size. */
	detail?: JsxRenderable;
	/** Icon or small picture. */
	media?: JsxRenderable;
	/** Makes the name a link that covers the attachment. */
	href?: string;
	/** Buttons, such as one that removes it. */
	actions?: JsxRenderable;
};

/**
 * A file that belongs to a message, or to one being written.
 *
 * @cssclass rui-message-attachment - Row.
 * @cssclass rui-message-attachment__media - Icon or small picture.
 * @cssclass rui-message-attachment__text - Column of name and detail.
 * @cssclass rui-message-attachment__name - File name.
 * @cssclass rui-message-attachment__detail - Second line.
 * @cssclass rui-message-attachment__actions - Buttons.
 */
export function RuiMessageAttachment({
	name,
	detail,
	media,
	href,
	actions,
	class: className,
	...props
}: RuiMessageAttachmentProps) {
	return (
		<div {...props} class={cx('rui-message-attachment', className)}>
			{media ? <div class="rui-message-attachment__media">{media}</div> : null}
			<div class="rui-message-attachment__text">
				{href ? (
					<a class="rui-message-attachment__name" href={href}>
						{name}
					</a>
				) : (
					<span class="rui-message-attachment__name">{name}</span>
				)}
				{detail ? <span class="rui-message-attachment__detail">{detail}</span> : null}
			</div>
			{actions ? <div class="rui-message-attachment__actions">{actions}</div> : null}
		</div>
	);
}

export type RuiMessageMarkerProps = JsxElementProps<HTMLLIElement> & {
	/** Stands out, for the first new message. */
	highlight?: boolean;
};

/**
 * A line between messages with a few words on it, such as a date or "New messages".
 *
 * @cssclass rui-message-marker - Row (`<li>`).
 * @cssclass rui-message-marker--highlight - In the accent color.
 */
export function RuiMessageMarker({ highlight, children, class: className, ...props }: RuiMessageMarkerProps) {
	return (
		<li {...props} class={cx('rui-message-marker', highlight && 'rui-message-marker--highlight', className)}>
			<span>{children}</span>
		</li>
	);
}
