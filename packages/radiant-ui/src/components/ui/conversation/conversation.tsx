import type { JsxCustomElementAttributes, JsxElementProps, JsxRenderable } from '@ecopages/jsx';
import { cx } from '@/lib/cx';
import { RuiConversation as RuiConversationElement, type RuiConversationProps } from './conversation.script';

/** The short way: the whole conversation around its messages. */
export type RuiConversationPresetProps = {
	/** Accessible name of the log. */
	label: string;
	/** See `RuiConversationMessages`. */
	skipOffscreen?: boolean;
	/** The messages, oldest first. */
	children?: JsxRenderable;
};

/** The composed form: the parts, written out. */
export type RuiConversationComposedProps = {
	/** Set it on `RuiConversationScroller`. */
	label?: never;
	/** Set it on `RuiConversationMessages`. */
	skipOffscreen?: never;
	/** `RuiConversationScroller` around `RuiConversationMessages`, and `RuiConversationJump`. */
	children: JsxRenderable;
};

export type RuiConversationViewProps = Omit<
	JsxCustomElementAttributes<RuiConversationElement, RuiConversationProps>,
	'children'
> &
	(RuiConversationPresetProps | RuiConversationComposedProps);

/**
 * Conversation view: a scrolling log for `RuiMessage` children, and a button that returns to the newest. With `label`
 * the children are the messages. Without it, write the parts as children.
 *
 * @remarks
 * Limit its height, or place it in a flex or grid area that does.
 *
 * It writes the live regions of the element, so that a view that hydrates around it finds no child it does not know. With
 * one, hydration would render the whole conversation anew.
 *
 * @cssclass rui-conversation - Host.
 *
 * @cssprop --rui-conversation-gap - Space between messages. Default: `--space-5`.
 * @cssprop --rui-conversation-padding - Inner space. Default: `--space-4`.
 */
export function RuiConversation({
	label,
	skipOffscreen,
	children,
	class: className,
	...props
}: RuiConversationViewProps) {
	const classes = cx('rui-conversation', className);
	if (label === undefined) {
		return (
			<RuiConversationElement {...props} class={classes}>
				{children}
				<LiveRegions />
			</RuiConversationElement>
		);
	}
	return (
		<RuiConversationElement {...props} class={classes}>
			<RuiConversationScroller label={label}>
				<RuiConversationMessages skipOffscreen={skipOffscreen}>{children}</RuiConversationMessages>
			</RuiConversationScroller>
			<RuiConversationJump />
			<LiveRegions />
		</RuiConversationElement>
	);
}

/** The regions that the `AnnouncerController` of the element sets up and writes to. */
function LiveRegions() {
	return (
		<>
			<span data-live-region="polite" />
			<span data-live-region="assertive" />
		</>
	);
}

export type RuiConversationScrollerProps = JsxElementProps<HTMLDivElement> & {
	/** Accessible name of the log. */
	label: string;
};

/**
 * The part that scrolls. Place `RuiConversationMessages` in it, and around that what scrolls with the messages, such as
 * a button that loads earlier ones. Stamps `[data-ref="scroller"]`.
 *
 * @cssclass rui-conversation__scroller - Scrolling log.
 */
export function RuiConversationScroller({ label, children, class: className, ...props }: RuiConversationScrollerProps) {
	return (
		<div
			{...props}
			class={cx('rui-conversation__scroller', className)}
			data-ref="scroller"
			role="log"
			aria-live="off"
			aria-label={label}
			tabindex={0}
		>
			{children}
		</div>
	);
}

export type RuiConversationMessagesProps = JsxElementProps<HTMLOListElement> & {
	/**
	 * Lays out and paints only the messages near the visible part, for a history of hundreds or more.
	 *
	 * @remarks All messages stay in the page, so find in page and screen readers reach them.
	 */
	skipOffscreen?: boolean;
};

/**
 * List of the messages, oldest first. Stamps `[data-ref="messages"]`.
 *
 * @cssclass rui-conversation__messages - List of messages.
 * @cssclass rui-conversation__messages--skip-offscreen - Messages far from view are not laid out.
 */
export function RuiConversationMessages({
	skipOffscreen,
	children,
	class: className,
	...props
}: RuiConversationMessagesProps) {
	return (
		<ol
			{...props}
			class={cx(
				'rui-conversation__messages',
				skipOffscreen && 'rui-conversation__messages--skip-offscreen',
				className,
			)}
			data-ref="messages"
			role="list"
		>
			{children}
		</ol>
	);
}

/**
 * Button that returns to the end, shown while the reader is away from it. Stamps `[data-ref="jump"]`.
 *
 * @remarks
 * Without children the element writes its text. An icon alone gets that text as its name, and `RuiConversationJumpText`
 * shows it beside the icon. Text or an `aria-label` of your own stays as it is.
 *
 * The element alone sets the text and `hidden`. If the view set them too, every render of the app, such as one for each
 * piece of a reply, would put the first values back.
 *
 * @cssclass rui-conversation__jump - Button that returns to the end.
 */
export function RuiConversationJump({ children, class: className, ...props }: JsxElementProps<HTMLButtonElement>) {
	return (
		<button {...props} type="button" class={cx('rui-conversation__jump', className)} data-ref="jump">
			{children}
		</button>
	);
}

/**
 * Text of the button, such as `3 new`, for a button with other content too. Stamps `[data-ref="jump-text"]`.
 *
 * @cssclass rui-conversation__jump-text - Text of the button.
 */
export function RuiConversationJumpText({ class: className, ...props }: JsxElementProps<HTMLSpanElement>) {
	return <span {...props} class={cx('rui-conversation__jump-text', className)} data-ref="jump-text" />;
}
