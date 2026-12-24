import type { JsxCustomElementAttributes } from '@ecopages/jsx';
import { cx } from '@/lib/cx';
import { RuiConversation as RuiConversationElement, type RuiConversationProps } from './conversation.script';

export type RuiConversationViewProps = JsxCustomElementAttributes<
	RuiConversationElement,
	RuiConversationProps & {
		/** Accessible name of the log. */
		label: string;
		/**
		 * Lays out and paints only the messages near the visible part, for a history of hundreds or more.
		 *
		 * @remarks All messages stay in the page, so find in page and screen readers reach them.
		 */
		skipOffscreen?: boolean;
	}
>;

/**
 * Conversation view: a scrolling log for `RuiMessage` children, and a button that returns to the newest.
 *
 * @remarks
 * Limit its height, or place it in a flex or grid area that does.
 *
 * The element alone sets the text and `hidden` of the button. If the view set them too, every render of the app, such as
 * one for each piece of a reply, would put the first values back.
 *
 * @cssclass rui-conversation - Host.
 * @cssclass rui-conversation__scroller - Scrolling log.
 * @cssclass rui-conversation__messages - List of messages.
 * @cssclass rui-conversation__messages--skip-offscreen - Messages far from view are not laid out.
 * @cssclass rui-conversation__jump - Button that returns to the end.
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
	return (
		<RuiConversationElement {...props} class={cx('rui-conversation', className)}>
			<div
				class="rui-conversation__scroller"
				data-ref="scroller"
				role="log"
				aria-live="off"
				aria-label={label}
				tabindex={0}
			>
				<ol
					class={cx(
						'rui-conversation__messages',
						skipOffscreen && 'rui-conversation__messages--skip-offscreen',
					)}
					data-ref="messages"
					role="list"
				>
					{children}
				</ol>
			</div>
			<button type="button" class="rui-conversation__jump" data-ref="jump" />
		</RuiConversationElement>
	);
}
