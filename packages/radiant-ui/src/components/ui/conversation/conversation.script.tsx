import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, bindTo, customElement, onEvent, onUpdated, prop, ref, state } from '@ecopages/radiant';
import { createAnnouncerController } from '../../../controllers/announcer-controller';
import { createMutationController } from '../../../controllers/mutation-controller';
import { createStickToBottomController, isLastElement } from '../../../controllers/stick-to-bottom-controller';

export type RuiConversationProps = {
	/** Text of the button that returns to the end. Default: `Jump to latest`. */
	jumpLabel?: string;
	/** Its text while there are messages below, where `{count}` is how many. Default: `{count} new`. */
	unseenLabel?: string;
};

export const CONVERSATION_JUMP_LABEL = 'Jump to latest';
export const CONVERSATION_UNSEEN_LABEL = '{count} new';

/**
 * `<rui-conversation>` — a scrolling log of messages that follows the newest one.
 *
 * The custom element is a behavior host: it does not render the messages. Place light-DOM children that match the
 * contract below, or use the `RuiConversation` view and its parts, which stamp the same targets. Then add, change and
 * remove messages in the list as you like.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-ref="scroller"]` — scrolling element: `role="log"`, `aria-live="off"`, `tabindex="0"` and a name.
 * - `[data-ref="messages"]` — list whose children are the messages, oldest first.
 *
 * Optional:
 * - `[data-ref="jump"]` — button that returns to the end. Host sets `hidden` and, when it has no elements of its own, its
 *   text. Otherwise that text is its `aria-label`.
 * - `[data-ref="jump-text"]` — in the button: host writes the text here instead.
 *
 * Per message:
 * - `aria-busy="true"` — while it is being written. Remove it when the message is complete.
 * - `data-own` — written by the reader, so it is not read out.
 * - `[data-message-text]` — what is read out. Without one, the whole message is.
 *
 * @element rui-conversation
 *
 * @attr {string} jump-label - Text of the button that returns to the end. Default: `Jump to latest`.
 * @attr {string} unseen-label - Its text while there are messages below, with `{count}`. Default: `{count} new`.
 *
 * @remarks
 * It follows new messages, and text that streams into one, while the reader is at the end. A scroll up stops that, and
 * reaching the end again, or `scrollToEnd()`, resumes it. Focus on a control in a message stops it too, until focus
 * leaves the messages with the end still in view, so typing in a form is not interrupted. Messages added above keep the
 * ones in view in place.
 *
 * The log's own live region is off, because screen readers differ in whether they wait for a busy message. The element
 * reads each message out itself, once, when it is added complete or when it stops being busy. It reads nothing that was
 * there when it connected, was added above others, or is the reader's own.
 */
@customElement('rui-conversation')
export class RuiConversation extends RadiantElement {
	declare readonly [JSX_PROPS]?: RuiConversationProps;

	@prop({ type: String, defaultValue: CONVERSATION_JUMP_LABEL }) jumpLabel: string;
	@prop({ type: String, defaultValue: CONVERSATION_UNSEEN_LABEL }) unseenLabel: string;

	@state
	@bindTo({ ref: 'jump', bool: 'hidden' })
	atEnd = true;

	@state unseen = 0;

	@ref('scroller', { required: true }) scrollerTarget: HTMLElement | null;
	@ref('messages', { required: true }) messagesTarget: HTMLElement | null;
	@ref('jump') jumpTarget: HTMLElement | null;
	@ref('jump-text') jumpTextTarget: HTMLElement | null;

	private readonly announcer = createAnnouncerController(this, { getContainer: () => this });
	private readonly stick = createStickToBottomController(this, {
		getScroller: () => this.scrollerTarget,
		getContent: () => this.messagesTarget!,
		onState: ({ atBottom, unseen }) => {
			this.atEnd = atBottom;
			this.unseen = unseen;
		},
	});

	private readonly messageChanges = createMutationController(this, {
		getTarget: () => this.messagesTarget,
		options: { childList: true, subtree: true, attributeFilter: ['aria-busy'], attributeOldValue: true },
		onMutate: (records) => this.announceComplete(records),
	});

	/** @remarks Watches its children for parts, and not all descendants, because messages change often. */
	constructor() {
		super();
		createMutationController(this, {
			getTarget: () => this,
			options: { childList: true },
			onMutate: () => this.syncParts(),
		});
	}

	protected override onConnected(): void {
		this.announcer.prepare();
		this.syncParts();
	}

	/** @remarks The element can connect before its parts are in it, and the app can add or replace one at any time. */
	private syncParts(): void {
		this.stick.attach();
		this.messageChanges.attach();
		this.jumpTarget?.toggleAttribute('hidden', this.atEnd);
		this.syncJumpText();
	}

	/** Scrolls to the newest message and follows from there, such as after the reader sends one. */
	scrollToEnd(options?: { behavior?: ScrollBehavior }): void {
		this.stick.scrollToBottom(options);
	}

	@onUpdated(['jumpLabel', 'unseenLabel', 'unseen'])
	syncJumpText(): void {
		const { jumpTarget: jump, jumpTextTarget } = this;
		if (!jump) return;
		const text = this.unseen > 0 ? this.unseenLabel.replaceAll('{count}', String(this.unseen)) : this.jumpLabel;
		const target = jumpTextTarget ?? (jump.childElementCount === 0 ? jump : null);
		if (target) target.textContent = text;
		else jump.setAttribute('aria-label', text);
	}

	/** @remarks Focus moves to the log, because the button hides at the end and would drop it. */
	@onEvent({ ref: 'jump', type: 'click' })
	onJumpClick(): void {
		const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		this.scrollToEnd({ behavior: reduced ? 'auto' : 'smooth' });
		this.scrollerTarget?.focus({ preventScroll: true });
	}

	private announceComplete(records: MutationRecord[]): void {
		const complete = new Set<Element>();
		for (const record of records) {
			if (record.type === 'attributes') {
				if (record.oldValue === 'true') complete.add(record.target as Element);
			} else if (record.target === this.messagesTarget && isLastElement(record.nextSibling)) {
				for (const node of record.addedNodes) {
					if (node instanceof Element) complete.add(node);
				}
			}
		}
		for (const message of complete) {
			const isMessage = message.parentElement === this.messagesTarget;
			if (isMessage && message.ariaBusy !== 'true' && !message.hasAttribute('data-own')) {
				this.announcer.announce(messageText(message));
			}
		}
	}
}

function messageText(message: Element): string {
	const parts = message.querySelectorAll('[data-message-text]');
	return Array.from(parts.length > 0 ? parts : [message], (part) => part.textContent?.trim() ?? '').join(' ');
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-conversation': RuiConversation;
	}
}
