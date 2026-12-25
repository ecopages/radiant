import { bindController, type Controller, type ControllerHost } from './controller';

/**
 * Milliseconds a live region stays empty before a message is written into it.
 *
 * @remarks Browsers update the accessibility tree after a task, so clearing and refilling a region in one task (or
 * one microtask apart) looks like no change and a repeated message is dropped. A gap long enough for an
 * accessibility tree update makes the refill a real text change.
 */
export const DEFAULT_ANNOUNCER_GAP_MS = 100;

/** Where an `AnnouncerController` puts its live regions, and how they look and wait. */
export type AnnouncerControllerConfig = {
	/** The element the two regions are appended to, read by `prepare()` and `announce()`. `null` creates none yet. */
	getContainer: () => HTMLElement | null;
	/** A class for both regions, such as a component's BEM element. They are visually hidden by inline styles either way. */
	className?: string;
	/** Milliseconds between clearing a region and writing to it. Default `DEFAULT_ANNOUNCER_GAP_MS`. */
	gap?: number;
};

export type AnnounceOptions = {
	/** Announce from the assertive region, which interrupts the screen reader. Default `false` (polite). */
	assertive?: boolean;
};

type Politeness = 'polite' | 'assertive';

type Region = {
	node: HTMLElement | null;
	/** The view wrote the node, so it stays when the controller goes. */
	isAuthored: boolean;
	/** The node came into the container since the last gap began, so a screen reader may not have seen it empty yet. */
	isNew: boolean;
	pending: string[];
	timer: ReturnType<typeof setTimeout> | null;
};

/** Hides a region visually while keeping it in the accessibility tree, without a stylesheet. */
const VISUALLY_HIDDEN: Partial<CSSStyleDeclaration> = {
	position: 'absolute',
	width: '1px',
	height: '1px',
	padding: '0',
	margin: '-1px',
	overflow: 'hidden',
	clip: 'rect(0, 0, 0, 0)',
	whiteSpace: 'nowrap',
	border: '0',
};

/**
 * Announces messages to screen readers through a polite and an assertive live region.
 *
 * @remarks
 * A screen reader announces a live region only when its text changes, and ignores a region inserted already
 * holding text. So the regions are inserted empty, by `prepare()`, before the first message, and each message
 * clears its region and is written after `gap`: a repeated message announces again, and messages sent to one region
 * within the gap are joined into one announcement, as sentences, instead of the last one overwriting the rest.
 *
 * Both regions are `aria-atomic` and visually hidden, the assertive one marked `data-assertive`. Keep an element
 * with `role="alert"` (an error toast) out of them: it announces itself, and a screen reader can read an alert nested
 * in a live region twice.
 *
 * A view can write the two regions itself, as empty children of the container marked `data-live-region="polite"` and
 * `data-live-region="assertive"`. The controller then uses those and adds nothing, so a view that hydrates around the
 * container finds only children it knows.
 *
 * `attach()` creates nothing, because a host's attributes and rendered children are not settled when it runs: call
 * `prepare()` from `onConnected`, or when the owner starts needing announcements. `announce()` also prepares, and so does
 * the write after the gap, for a container that appeared or replaced its children since. `destroy()` cancels pending messages and removes both regions.
 */
export class AnnouncerController implements Controller {
	private readonly regions: Record<Politeness, Region> = {
		polite: { node: null, isAuthored: false, isNew: false, pending: [], timer: null },
		assertive: { node: null, isAuthored: false, isNew: false, pending: [], timer: null },
	};

	constructor(private readonly config: AnnouncerControllerConfig) {}

	attach(): void {}

	/**
	 * Inserts the two empty regions into `getContainer()`, unless they are already there.
	 *
	 * @remarks
	 * Regions of the view that arrive later take the place of the inserted ones.
	 *
	 * They are `<span>` elements, since a container's own children are more often a `<div>`: hydration finds
	 * those by tag, and cannot tell them from an added node of the same tag beside them.
	 */
	prepare(): void {
		const container = this.config.getContainer();
		if (!container) {
			return;
		}
		for (const politeness of ['polite', 'assertive'] as const) {
			const region = this.regions[politeness];
			const authored = findAuthoredRegion(container, politeness);
			const own = region.isAuthored ? null : region.node;
			const current = authored ?? own;
			if (current && current === region.node && current.parentNode === container) {
				continue;
			}
			if (authored) own?.remove();
			else if (own) own.textContent = '';
			region.isAuthored = authored !== null;
			region.isNew = true;
			region.node = this.setUpRegion(authored ?? own ?? document.createElement('span'), politeness);
			if (!authored) {
				container.append(region.node);
			}
		}
	}

	/**
	 * Announces `message` after the gap, joined with any other message sent to the same region within it.
	 *
	 * @remarks An empty message, or one sent while `getContainer()` returns `null`, announces nothing.
	 */
	announce(message: string, { assertive = false }: AnnounceOptions = {}): void {
		if (!message || !this.config.getContainer()) {
			return;
		}
		this.prepare();
		const region = this.regions[assertive ? 'assertive' : 'polite'];
		if (!region.node) {
			return;
		}
		region.pending.push(message);
		if (region.timer != null) {
			return;
		}
		region.node.textContent = '';
		this.writeAfterGap(region);
	}

	/** @remarks A region that came during the gap gets a gap of its own. */
	private writeAfterGap(region: Region): void {
		region.isNew = false;
		region.timer = setTimeout(() => {
			region.timer = null;
			const container = this.config.getContainer();
			this.prepare();
			if (container && region.isNew) {
				this.writeAfterGap(region);
				return;
			}
			if (container && region.node) region.node.textContent = joinSentences(region.pending);
			region.pending = [];
		}, this.config.gap ?? DEFAULT_ANNOUNCER_GAP_MS);
	}

	destroy(): void {
		for (const region of Object.values(this.regions)) {
			if (region.timer != null) {
				clearTimeout(region.timer);
			}
			region.timer = null;
			region.pending = [];
			if (region.isAuthored) region.node!.textContent = '';
			else region.node?.remove();
			region.node = null;
			region.isAuthored = false;
			region.isNew = false;
		}
	}

	private setUpRegion(node: HTMLElement, politeness: Politeness): HTMLElement {
		node.setAttribute('aria-live', politeness);
		node.setAttribute('aria-atomic', 'true');
		if (politeness === 'assertive') {
			node.setAttribute('data-assertive', '');
		}
		if (this.config.className) {
			node.className = this.config.className;
		}
		Object.assign(node.style, VISUALLY_HIDDEN);
		return node;
	}
}

/** @remarks Reads the children, because a host also prepares in a server render, whose selectors do not know `:scope`. */
function findAuthoredRegion(container: HTMLElement, politeness: Politeness): HTMLElement | null {
	const children = Array.from(container.children) as HTMLElement[];
	return children.find((child) => child.getAttribute('data-live-region') === politeness) ?? null;
}

/** Joins messages into sentences without doubling terminal punctuation: `['Saved', 'Synced!']` reads `Saved. Synced!`. */
export function joinSentences(parts: string[]): string {
	return parts
		.map((part, index) => (index === parts.length - 1 || /[.!?]$/.test(part) ? part : `${part}.`))
		.join(' ');
}

/**
 * Creates an `AnnouncerController` that is destroyed, removing its regions, when `host` disconnects.
 *
 * @example
 * ```ts
 * // in a RadiantElement subclass
 * private readonly announcer = createAnnouncerController(this, { getContainer: () => this });
 * // call this.announcer.prepare() from onConnected, then:
 * this.announcer.announce('3 results');
 * ```
 */
export function createAnnouncerController(
	host: ControllerHost,
	config: AnnouncerControllerConfig,
): AnnouncerController {
	return bindController(host, new AnnouncerController(config));
}
