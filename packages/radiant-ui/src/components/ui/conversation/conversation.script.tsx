import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, bindTo, customElement, onEvent, onUpdated, prop, ref, state } from '@ecopages/radiant';
import { isServer } from '@ecopages/radiant/is-server';
import { warnOnceInDevelopment } from '@ecopages/radiant/helpers/dev-warnings';
import { createAnnouncerController, joinSentences } from '../../../controllers/announcer-controller';
import { createMutationController } from '../../../controllers/mutation-controller';
import type { RuiAttachmentOutcome } from '../attachment/attachment.script';
import { createStickToBottomController, elementsAddedAtEnd } from '../../../controllers/stick-to-bottom-controller';

export type RuiConversationProps = {
	/** Text of the button that returns to the end. Default: `Jump to latest`. */
	jumpLabel?: string;
	/** Its text while there are messages below, where `{count}` is how many. Default: `{count} new`. */
	unseenLabel?: string;
};

export const CONVERSATION_JUMP_LABEL = 'Jump to latest';
export const CONVERSATION_UNSEEN_LABEL = '{count} new';
const MESSAGE_PART = '[data-message-text]';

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
 * - `[data-ref="messages"]` — in the scroller, list whose children are the messages, oldest first. It can come later, or
 *   give its place to another list, as for another chat.
 *
 * Optional:
 * - `[data-ref="jump"]` — button that returns to the end. Host sets `hidden`, and its text when it is empty. With content
 *   but no text or `aria-label` of its own, such as an icon, that text becomes its `aria-label`.
 * - `[data-ref="jump-text"]` — in the button: host writes the text here instead.
 * - `[data-live-region="polite"]` and `[data-live-region="assertive"]` — empty direct children, where host writes what is
 *   read out. Without them it adds its own, which a view that hydrates around the element does not know.
 *
 * Per message:
 * - `aria-busy="true"` — while it is being written. Remove it when the message is complete. A row that stays last, such as
 *   one that says somebody is typing, keeps it: messages that come in above it count as new.
 * - `data-own` — written by the reader, so it is not read out. Only the outcomes of its attachments are.
 * - `[data-message-text]` — what is read out, such as the text or the name of a file. Each is a sentence of its own, and
 *   one inside another is not read twice. Without any, the whole message is read. Buttons are left out, unless they are
 *   marked themselves.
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
 * reads each message out itself, once, when it is added complete or when it stops being busy. When all
 * messages in the list came together, it reads the last. It reads nothing that was
 * there when it connected, was added above others, or is the reader's own. A list that is added later counts as history,
 * with the messages in it.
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

	@ref('scroller') scrollerTarget: HTMLElement | null;
	@ref('messages') messagesTarget: HTMLElement | null;
	@ref('jump') jumpTarget: HTMLElement | null;
	@ref('jump-text') jumpTextTarget: HTMLElement | null;

	private readonly announcer = createAnnouncerController(this, { getContainer: () => this });
	private readonly stick = createStickToBottomController(this, {
		getScroller: () => this.scrollerTarget,
		getContent: () => this.messagesTarget,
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

	/** What the element itself wrote on the jump button. Anything else there is the app's. */
	private written: { jump: Element; text: string; label: string | null } | null = null;

	/** @remarks Changes in the messages come often, and hold no part. */
	constructor() {
		super();
		createMutationController(this, {
			getTarget: () => this,
			options: { childList: true, subtree: true },
			onMutate: (records) => {
				const messages = this.messagesTarget;
				if (records.some(({ target }) => !messages?.contains(target))) this.syncParts();
			},
		});
	}

	protected override onConnected(): void {
		this.syncParts();
	}

	/** @remarks The element can connect before its parts are in it, and the app can add or replace one at any time. */
	private syncParts(): void {
		this.announcer.prepare();
		this.stick.attach();
		this.messageChanges.attach();
		this.jumpTarget?.toggleAttribute('hidden', this.atEnd);
		this.syncJumpText();
		if (this.querySelector(':scope > li')) {
			warnOnceInDevelopment('rui-conversation:scroller', () => {
				return '[@ecopages/radiant-ui] A rui-conversation has messages outside a list. Give RuiConversation a `label` to build it around them, or place them in a RuiConversationScroller and RuiConversationMessages.';
			});
		}
		if (this.querySelectorAll('[data-ref="jump"]').length > 1) {
			warnOnceInDevelopment('rui-conversation:jump', () => {
				return '[@ecopages/radiant-ui] A rui-conversation keeps one button that returns to the end up to date. Remove the other RuiConversationJump.';
			});
		}
	}

	/** Scrolls to the newest message and follows from there, such as after the reader sends one. */
	scrollToEnd(options?: { behavior?: ScrollBehavior }): void {
		this.stick.scrollToBottom(options);
	}

	/** @remarks Not on the server: in the browser the text would look like the app's own. */
	@onUpdated(['jumpLabel', 'unseenLabel', 'unseen'])
	syncJumpText(): void {
		if (isServer) return;
		const { jumpTarget: jump, jumpTextTarget } = this;
		if (!jump) return;
		const text = this.unseen > 0 ? this.unseenLabel.replaceAll('{count}', String(this.unseen)) : this.jumpLabel;
		const last = this.written?.jump === jump ? this.written : { text: '', label: null };
		const isEmpty = jump.childElementCount === 0 && ['', last.text].includes(jump.textContent!.trim());
		const target = jumpTextTarget ?? (isEmpty ? jump : null);
		if (target && target.textContent !== text) target.textContent = text;

		const label = jump.textContent!.trim() === '' ? text : null;
		if (jump.getAttribute('aria-label') === last.label) setLabel(jump, label);
		this.written = { jump, text: isEmpty ? text : '', label };
	}

	/** @remarks Focus moves to the log, because the button hides at the end and would drop it. */
	@onEvent({ ref: 'jump', type: 'click' })
	onJumpClick(): void {
		const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		this.scrollToEnd({ behavior: reduced ? 'auto' : 'smooth' });
		this.scrollerTarget?.focus({ preventScroll: true });
	}

	/**
	 * @remarks When no message from before a batch is left, the app most likely loaded a history or shows another chat, and
	 * nothing tells that from new messages. So only the last one is read, which is the only one when a new chat begins.
	 */
	private announceComplete(records: MutationRecord[]): void {
		const list = this.messagesTarget;
		if (!list) return;
		const added = elementsAddedAtEnd(records, list);
		const news = added[0] === list.firstElementChild ? added.slice(-1) : added;
		const complete = new Set(news);
		for (const { type, target, oldValue } of records) {
			if (type === 'attributes' && oldValue === 'true') complete.add(target as Element);
		}
		const outcomes = [...news.filter(isOwn), ...lateOwnContent(records)].flatMap(findOutcomes);
		this.announcer.announce(joinSentences([...new Set(outcomes)].map(({ text }) => text).filter(Boolean)));
		if (complete.size === 0) return;
		for (const message of list.children) {
			const isRead = complete.has(message) && message.ariaBusy !== 'true' && !isOwn(message);
			if (isRead) this.announcer.announce(messageText(message));
		}
	}
}

function isOwn(message: Element): boolean {
	return message.hasAttribute('data-own');
}

/**
 * What came into an attachment of the reader's own messages, such as the state of a file that had none.
 *
 * @remarks Not into one that is new itself: an app that swaps an old message for a form and back brings old outcomes.
 */
function lateOwnContent(records: MutationRecord[]): Element[] {
	const added = records.flatMap(({ addedNodes }) => Array.from(addedNodes));
	return records.flatMap(({ target, addedNodes }) => {
		if (addedNodes.length === 0) return [];
		const attachment = (target as Element).closest('[data-own] .rui-attachment');
		if (!attachment || added.some((node) => node.contains(attachment))) return [];
		return Array.from(addedNodes).filter((node) => node instanceof Element);
	});
}

/** The outcomes of uploads in `root`. Each later change is read out by the attachment itself. */
function findOutcomes(root: Element): RuiAttachmentOutcome[] {
	const inside = Array.from(root.querySelectorAll('rui-attachment-outcome'));
	return root.matches('rui-attachment-outcome') ? [root as RuiAttachmentOutcome, ...inside] : inside;
}

function setLabel(button: HTMLElement, label: string | null): void {
	if (label === null) button.removeAttribute('aria-label');
	else button.setAttribute('aria-label', label);
}

function messageText(message: Element): string {
	const parts = Array.from(message.querySelectorAll(MESSAGE_PART));
	const texts = (parts.length > 0 ? parts : [message]).map((part) => readText(part).replace(/\s+/g, ' ').trim());
	return joinSentences(texts.filter(Boolean));
}

/** The text in `root` with a space around each block, and without its buttons and the parts that are read on their own. */
function readText(root: Element): string {
	return Array.from(root.childNodes, (node) => {
		if (!(node instanceof Element)) return node.nodeType === Node.TEXT_NODE ? node.textContent : '';
		if (node.matches(`button, ${MESSAGE_PART}`)) return '';
		const isInline = getComputedStyle(node).display.startsWith('inline') && node.localName !== 'br';
		return isInline ? readText(node) : ` ${readText(node)} `;
	}).join('');
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-conversation': RuiConversation;
	}
}
