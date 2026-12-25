import { bindController, type Controller, type ControllerHost } from './controller';

/** What a `StickToBottomController` reports through `onState`. */
export type StickToBottomState = {
	/** The controller keeps the end of the content in view as the content changes. */
	following: boolean;
	/** The scroller is within `threshold` of its end. */
	atBottom: boolean;
	/** Items appended to the end of the content since following stopped. */
	unseen: number;
};

/** The elements and callback of a `StickToBottomController`. */
export type StickToBottomControllerConfig = {
	/** The scrolling element. Read on `attach()`. */
	getScroller: () => HTMLElement | null;
	/** The element whose element children are the items, in order along the block axis. Read on `attach()`. Defaults to the scroller. */
	getContent?: () => HTMLElement | null;
	/** How far from the end, in px, still counts as at the bottom. Default 16. */
	threshold?: number;
	/** Receives the state on `attach()` and each time it changes. */
	onState?: (state: StickToBottomState) => void;
};

const DEFAULT_THRESHOLD_PX = 16;

/**
 * The elements a batch of mutations brought to the end of `list`, in its order.
 *
 * @remarks
 * A renderer can insert the items of one render in any order, so what counts is where they are after it. An item is at
 * the end when only others of the batch follow, or busy ones (`aria-busy="true"`), such as a row that says somebody is
 * typing. An item that only moved is not new.
 */
export function elementsAddedAtEnd(records: readonly MutationRecord[], list: Element): Element[] {
	const isNew = new Map<Node, boolean>();
	for (const { target, addedNodes, removedNodes } of records) {
		if (target !== list) continue;
		for (const node of removedNodes) isNew.set(node, isNew.get(node) ?? false);
		for (const node of addedNodes) isNew.set(node, isNew.get(node) ?? true);
	}
	const added: Element[] = [];
	if (isNew.size === 0) return added;
	for (let item = list.lastElementChild; item; item = item.previousElementSibling) {
		if (isNew.get(item)) added.push(item);
		else if (item.ariaBusy !== 'true') break;
	}
	return added.reverse();
}

/** Items are observed by their border box, so padding or a border that grows them keeps the end in view too. */
const BORDER_BOX: ResizeObserverOptions = { box: 'border-box' };

/**
 * Keeps a scroller pinned to its newest content while the reader is at the bottom, and lets go when they scroll up.
 *
 * @remarks
 * `attach()` scrolls to the end and starts following. A scroll up that leaves the bottom stops following; a scroll
 * down that reaches the bottom, or `scrollToBottom()`, starts it again. A scroll up that stays within `threshold`
 * keeps following. While following, appended items, items that grow (streamed text) and a scroller that shrinks
 * keep the end in view, and so does what stands beside the content in the scroller, such as a line that says a reply is
 * on its way: a `MutationObserver` sees children come and go and a `ResizeObserver` watches the scroller, its children
 * and each item. While not following, element children added at the end of the content, or above busy ones that stay
 * last, count as `unseen`, and the controller keeps the first visible item where it was when content above it is
 * prepended or changes size. When the content fits without scrolling there is nothing to scroll back to, so the
 * controller follows.
 *
 * It also stops following while focus is on something inside the scroller, such as a field of a form in an item, so
 * content that arrives does not move what the reader works in. Following starts again when focus leaves the scroller's
 * content while the end is in view. When content arrived below in the meantime it does not, because that would move
 * the reader for leaving a field: they reach the end or `scrollToBottom()` is called, as after a scroll up. Focus on
 * the scroller itself does not stop it. An embedded page (`iframe`) counts too. It sends no focus event, so the
 * controller looks for it when the content changes.
 *
 * It does that anchoring itself and sets `overflow-anchor: none` on the scroller while attached, restoring the
 * previous inline value on `destroy()`, because native scroll anchoring is missing in some browsers and would add
 * its own correction to the controller's in others.
 *
 * It writes no ARIA. A chat or log container wants `role="log"`, and an item that streams in wants `aria-busy` until
 * it is complete, so a screen reader reads it once.
 *
 * @example
 * ```ts
 * const stick = new StickToBottomController({
 *   getScroller: () => scroller,
 *   getContent: () => log,
 *   onState: ({ atBottom, unseen }) => {
 *     jump.hidden = atBottom;
 *     jump.textContent = unseen ? `${unseen} new` : 'Latest';
 *   },
 * });
 * stick.attach();
 * jump.addEventListener('click', () => stick.scrollToBottom({ behavior: 'smooth' }));
 * ```
 */
export class StickToBottomController implements Controller {
	private scroller: HTMLElement | null = null;
	private content: HTMLElement | null = null;
	private resize: ResizeObserver | null = null;
	private mutation: MutationObserver | null = null;
	private previousOverflowAnchor = '';
	private following = true;
	private atBottom = false;
	/** Following stopped for focus inside, not for a scroll up, so it starts again once focus has left the end. */
	private pausedByFocus = false;
	/** What had focus inside when `scrollToBottom()` was called. It does not stop following until focus moves. */
	private overruled: Element | null = null;
	private unseen = 0;
	private lastOffset = 0;
	private lastScrollHeight = 0;
	private anchor: Element | null = null;
	private anchorTop = 0;
	private reported: StickToBottomState | null = null;

	constructor(private readonly config: StickToBottomControllerConfig) {}

	get state(): StickToBottomState {
		return { following: this.following, atBottom: this.atBottom, unseen: this.unseen };
	}

	/**
	 * @remarks
	 * Attaching again with the same scroller and content changes nothing; with others it moves there and starts
	 * following again, unless focus is already inside. Without a scroller yet it attaches to nothing: attach again once
	 * there is one.
	 */
	attach(): void {
		const scroller = this.config.getScroller();
		const content = this.config.getContent?.() ?? scroller;
		if (scroller === this.scroller && content === this.content) {
			return;
		}
		this.destroy();
		if (!scroller || !content) {
			return;
		}
		this.scroller = scroller;
		this.content = content;
		this.previousOverflowAnchor = scroller.style.overflowAnchor;
		scroller.style.overflowAnchor = 'none';
		scroller.addEventListener('scroll', this.onScroll, { passive: true });
		scroller.addEventListener('focusin', this.onFocusIn);
		scroller.addEventListener('focusout', this.onFocusOut);
		const resize = new ResizeObserver(() => this.reconcile());
		resize.observe(scroller);
		resize.observe(content);
		for (const item of [...scroller.children, ...content.children]) {
			resize.observe(item, BORDER_BOX);
		}
		this.resize = resize;
		this.mutation = new MutationObserver((records) => this.onMutation(records));
		this.mutation.observe(content, { childList: true });
		this.mutation.observe(scroller, { childList: true });
		this.follow();
		if (this.following) {
			this.pin();
		} else {
			this.remember();
			this.record();
			this.atBottom = this.isAtBottom();
		}
		this.report();
	}

	destroy(): void {
		if (!this.scroller) {
			return;
		}
		this.scroller.removeEventListener('scroll', this.onScroll);
		this.scroller.removeEventListener('focusin', this.onFocusIn);
		this.scroller.removeEventListener('focusout', this.onFocusOut);
		this.scroller.style.overflowAnchor = this.previousOverflowAnchor;
		this.resize!.disconnect();
		this.mutation!.disconnect();
		this.resize = null;
		this.mutation = null;
		this.scroller = null;
		this.content = null;
		this.anchor = null;
		this.reported = null;
	}

	/**
	 * Scrolls to the end, clears `unseen` and follows again, also while focus is inside, until it moves to another
	 * element there.
	 *
	 * @remarks
	 * With `behavior: 'smooth'`, content that changes size during the animation pins at once and ends it. Does
	 * nothing before `attach()` or after `destroy()`.
	 */
	scrollToBottom({ behavior = 'auto' }: { behavior?: ScrollBehavior } = {}): void {
		if (!this.scroller) {
			return;
		}
		this.following = true;
		this.pausedByFocus = false;
		this.overruled = this.focusedInside();
		this.unseen = 0;
		if (behavior === 'smooth') {
			this.scroller.scrollTo({ top: this.scroller.scrollHeight, behavior });
		} else {
			this.pin();
		}
		this.report();
	}

	/**
	 * Stops following without scrolling, as a scroll up would.
	 *
	 * @remarks Does nothing before `attach()` or after `destroy()`.
	 */
	release(): void {
		if (!this.scroller) {
			return;
		}
		this.following = false;
		this.pausedByFocus = false;
		this.record();
		this.report();
	}

	private readonly onFocusIn = (): void => {
		if (this.syncFocus()) {
			this.record();
			this.report();
		}
	};

	/**
	 * @remarks While focus moves, the document has no focused element, so the event tells where it goes. When the window
	 * loses focus the event tells nothing, and the document still has the element.
	 */
	private readonly onFocusOut = ({ relatedTarget }: FocusEvent): void => {
		if (!this.isInside(relatedTarget as Element | null)) {
			this.syncFocus();
			this.report();
		}
	};

	private readonly onScroll = (): void => {
		const offset = this.scroller!.scrollTop;
		const atBottom = this.isAtBottom();
		if (offset < this.lastOffset && !atBottom) {
			this.following = false;
			this.pausedByFocus = false;
		} else if (!this.following && offset > this.lastOffset && atBottom) {
			this.follow();
		}
		this.remember();
		this.atBottom = atBottom;
		this.record();
		this.report();
	};

	private onMutation(records: MutationRecord[]): void {
		const released = this.syncFocus() || this.releaseIfScrolledUp();
		if (!this.following) {
			this.unseen += elementsAddedAtEnd(records, this.content!).length;
		}
		for (const record of records) {
			for (const node of record.addedNodes) {
				if (node instanceof Element) {
					this.resize!.observe(node, BORDER_BOX);
				}
			}
			for (const node of record.removedNodes) {
				if (node instanceof Element) {
					this.resize!.unobserve(node);
				}
			}
		}
		this.reconcile(released);
	}

	/** Follows from the end the reader is at, or waits to while focus is inside. */
	private follow(): void {
		this.following = true;
		this.pausedByFocus = false;
		this.overruled = null;
		this.unseen = 0;
		this.syncFocus();
	}

	/**
	 * Stops following while focus is inside, and starts again once it has left the end.
	 *
	 * @remarks
	 * Content changes ask too, because no event tells that focus went into an embedded page, and browsers differ in
	 * whether removing the focused element sends one.
	 *
	 * @returns Whether it stopped following.
	 */
	private syncFocus(): boolean {
		const focused = this.focusedInside();
		if (focused !== this.overruled) {
			this.overruled = null;
		}
		if (this.following && focused && !this.overruled) {
			this.following = false;
			this.pausedByFocus = true;
			return true;
		}
		if (this.pausedByFocus && !focused) {
			this.pausedByFocus = false;
			this.following = this.atBottom;
		}
		return false;
	}

	private focusedInside(): Element | null {
		const { activeElement } = this.scroller!.getRootNode() as Document | ShadowRoot;
		return this.isInside(activeElement) ? activeElement : null;
	}

	private isInside(element: Element | null): boolean {
		return element !== this.scroller && this.scroller!.contains(element);
	}

	/** @param released - The caller already stopped following for focus inside or a scroll up, so the remembered anchor is stale. */
	private reconcile(released = false): void {
		const scroller = this.scroller!;
		const stale = this.syncFocus() || this.releaseIfScrolledUp() || released;
		if (!this.following && scroller.scrollHeight <= scroller.clientHeight) {
			this.follow();
		}
		if (this.following) {
			this.pin();
		} else {
			if (stale) {
				this.record();
			} else {
				this.restoreAnchor();
			}
			this.atBottom = this.isAtBottom();
		}
		this.report();
	}

	/**
	 * Stops following when the scroller moved up since the controller last saw it, to more than `threshold` from the
	 * end it had then, and is not at the end now.
	 *
	 * @remarks
	 * A scroll moves the position before its `scroll` event is delivered, so content that changes in between would
	 * otherwise pin and undo the reader's scroll up. The distance is measured against the scroll height remembered
	 * with the position, so several small scrolls add up, and content that grew since does not count. A position the
	 * browser clamped after content was removed is at the end, so it keeps following. The anchor remembered before
	 * the scroll is stale on a release, so the caller records a new one instead of restoring it.
	 *
	 * @returns Whether it stopped following.
	 */
	private releaseIfScrolledUp(): boolean {
		const { scrollTop, clientHeight } = this.scroller!;
		const threshold = this.config.threshold ?? DEFAULT_THRESHOLD_PX;
		if (
			!this.following ||
			scrollTop >= this.lastOffset ||
			this.lastScrollHeight - scrollTop - clientHeight <= threshold ||
			this.isAtBottom()
		) {
			return false;
		}
		this.following = false;
		this.remember();
		return true;
	}

	/** Remembers the scroll position and height the controller last saw, for `onScroll` and `releaseIfScrolledUp`. */
	private remember(): void {
		this.lastOffset = this.scroller!.scrollTop;
		this.lastScrollHeight = this.scroller!.scrollHeight;
	}

	/** @remarks Scrolls with `behavior: 'instant'`, so a scroller with `scroll-behavior: smooth` reaches the end at once. */
	private pin(): void {
		const scroller = this.scroller!;
		scroller.scrollTo({ top: scroller.scrollHeight, behavior: 'instant' });
		this.remember();
		this.atBottom = true;
	}

	private restoreAnchor(): void {
		const scroller = this.scroller!;
		if (this.anchor?.parentElement === this.content) {
			const delta = this.topOf(this.anchor) - this.anchorTop;
			if (delta !== 0) {
				scroller.scrollTo({ top: scroller.scrollTop + delta, behavior: 'instant' });
				this.remember();
			}
		}
		this.record();
	}

	/**
	 * Remembers the first item at least partly in view and where it sits, for `restoreAnchor`.
	 *
	 * @remarks Binary search over the items, which are in order along the block axis.
	 */
	private record(): void {
		const items = this.content!.children;
		const top = this.scroller!.getBoundingClientRect().top;
		let low = 0;
		let high = items.length;
		while (low < high) {
			const middle = (low + high) >> 1;
			if (items[middle]!.getBoundingClientRect().bottom <= top) {
				low = middle + 1;
			} else {
				high = middle;
			}
		}
		this.anchor = items[low] ?? null;
		this.anchorTop = this.anchor ? this.topOf(this.anchor) : 0;
	}

	private topOf(item: Element): number {
		return item.getBoundingClientRect().top - this.scroller!.getBoundingClientRect().top;
	}

	private isAtBottom(): boolean {
		const { scrollHeight, scrollTop, clientHeight } = this.scroller!;
		return scrollHeight - scrollTop - clientHeight <= (this.config.threshold ?? DEFAULT_THRESHOLD_PX);
	}

	private report(): void {
		const state = this.state;
		const last = this.reported;
		if (
			last &&
			last.following === state.following &&
			last.atBottom === state.atBottom &&
			last.unseen === state.unseen
		) {
			return;
		}
		this.reported = state;
		this.config.onState?.(state);
	}
}

/**
 * Creates a `StickToBottomController` that attaches when `host` connects and is destroyed when it disconnects.
 *
 * @example
 * ```ts
 * // in a RadiantElement subclass
 * private readonly stick = createStickToBottomController(this, {
 *   getScroller: () => this.scroller,
 *   getContent: () => this.log,
 *   onState: (state) => this.showJump(state),
 * });
 * ```
 */
export function createStickToBottomController(
	host: ControllerHost,
	config: StickToBottomControllerConfig,
): StickToBottomController {
	return bindController(host, new StickToBottomController(config));
}
