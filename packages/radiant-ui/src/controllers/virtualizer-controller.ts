import { bindController, type Controller, type ControllerHost } from './controller';
import {
	alignVirtualOffset,
	findVirtualRange,
	virtualOffsets,
	type VirtualAlign,
	type VirtualItem,
	type VirtualView,
} from './virtual-range';

/** What a `VirtualizerController` asks the component to render. */
export type VirtualRange = {
	/** The first index to render, overscan included. */
	start: number;
	/** One past the last index to render. */
	end: number;
	/** The items from `start` to `end`, each with its offset and size along the axis. */
	items: VirtualItem[];
	/** The size of all items end to end: the length to give the element the rows sit in. */
	total: number;
};

/** Text for find in page to reach rows that are not rendered, and where their stand-ins go. */
export type VirtualFindable = {
	/** The text of the row at `index`, which its stand-in holds. */
	text: (index: number) => string;
	/** A positioned element at the scroller's start, such as the one sized to `total`. Read on `attach()` and `refresh()`. */
	getLayer: () => HTMLElement;
};

/** The scroller, items and callback of a `VirtualizerController`. */
export type VirtualizerControllerConfig = {
	/** The scrolling element. Offsets count from the start of its scrollable area. Read on `attach()`. */
	getScroller: () => HTMLElement;
	/** The number of items. Read on `attach()` and `refresh()`. */
	getCount: () => number;
	/** The size in px of an item that has not been measured. */
	estimate: (index: number) => number;
	/** Items rendered past each edge of the viewport. Default 4. */
	overscan?: number;
	/** Scroll along the inline axis instead of the block axis. Read on `attach()`. */
	horizontal?: boolean;
	/** Receives the range to render on `attach()` and `refresh()`, when the viewport resizes, and each time the range, an offset in it or `total` changes. */
	onRange: (range: VirtualRange) => void;
	/** Renders a `hidden="until-found"` stand-in for each row that is not rendered, so find in page reaches it. */
	findable?: VirtualFindable;
};

const DEFAULT_OVERSCAN = 4;

/**
 * Works out which rows of a long list are in view, so a component renders only those.
 *
 * @remarks
 * The controller renders no rows and writes no ARIA. On `attach()` and on each scroll or viewport resize it reports
 * the range to render through `onRange`, with each item's offset and size along the axis and the `total` size. The
 * component renders those rows at their offsets inside an element sized to `total`, and sets `aria-setsize` and
 * `aria-posinset` (or `aria-rowcount` and `aria-rowindex`), since the rendered rows are not the whole list.
 *
 * Sizes start from `estimate`. `measure(index, element)` replaces the estimate with the element's size. Measurements
 * are applied together in a microtask, then the range is reported again with the new offsets. When an item above the
 * viewport changes size, the scroll position moves by the difference, so the rows in view stay where they are. When
 * the viewport changes size, the range is reported again even if it is the same, so the component renders and
 * measures the rows again, which may wrap differently.
 *
 * `scrollToIndex` scrolls the item to where `align` says. For two frames after it, measurements put the item back
 * there, so an estimate that was off does not leave it misplaced; a smooth scroll is not corrected.
 *
 * With `findable`, the controller appends a stand-in holding `text(index)` to the layer for every item, hidden with
 * `hidden="until-found"` while its row is not rendered and with `hidden` while it is. Find in page matches the text of
 * a stand-in and fires `beforematch` on it; the controller then moves the stand-in to the row's offset and scrolls the
 * row to the center, where the browser shows the match, and hides the stand-in again on the next frame, once the row
 * is rendered. Keep the stand-ins displayed: a rule such as `[hidden] { display: none }` that reaches them hides them
 * from find in page. A stand-in costs one element per item, so it suits lists of thousands, not millions.
 *
 * @example
 * ```ts
 * const virtualizer = new VirtualizerController({
 *   getScroller: () => scroller,
 *   getCount: () => rows.length,
 *   estimate: () => 32,
 *   onRange: ({ items, total }) => {
 *     spacer.style.height = `${total}px`;
 *     list.replaceChildren(...items.map((item) => renderRow(item)));
 *     list.querySelectorAll('li').forEach((li, i) => virtualizer.measure(items[i].index, li));
 *   },
 * });
 * virtualizer.attach();
 * ```
 */
export class VirtualizerController implements Controller {
	private scroller: HTMLElement | null = null;
	private resize: ResizeObserver | null = null;
	private direction = 1;
	private sizes: number[] = [];
	private offsets = [0];
	private readonly measured = new Map<number, number>();
	private readonly queued = new Map<number, number>();
	private flushQueued = false;
	private viewportSize = { width: 0, height: 0 };
	private range: { start: number; end: number } | null = null;
	/**
	 * The item `scrollToIndex` put in place and where, kept for two frames so measurements put it back there.
	 *
	 * @remarks `auto` resolves to the nearer edge when it scrolls, and to the start once the item turns out taller than the viewport.
	 */
	private pending: { index: number; align: Exclude<VirtualAlign, 'auto'>; auto: boolean } | null = null;
	private pendingFrame = 0;
	private expectedOffset = 0;
	private layer: HTMLElement | null = null;
	private standIns: HTMLElement[] = [];
	private readonly standInIndex = new Map<Element, number>();
	/**
	 * The stand-in find in page is revealing, left `until-found` until the next frame.
	 *
	 * @remarks The browser stops revealing a match whose stand-in stops being `until-found` during `beforematch`.
	 */
	private revealing = -1;

	constructor(private readonly config: VirtualizerControllerConfig) {}

	/** @remarks Attaching again with the same scroller changes nothing; with another it moves there. */
	attach(): void {
		const scroller = this.config.getScroller();
		if (scroller === this.scroller) {
			return;
		}
		this.destroy();
		this.scroller = scroller;
		this.direction = this.config.horizontal && getComputedStyle(scroller).direction === 'rtl' ? -1 : 1;
		scroller.addEventListener('scroll', this.onScroll, { passive: true });
		this.viewportSize = { width: scroller.clientWidth, height: scroller.clientHeight };
		this.resize = new ResizeObserver(() => this.onResize());
		this.resize.observe(scroller);
		this.layout();
		this.update(true);
	}

	destroy(): void {
		if (!this.scroller) {
			return;
		}
		this.scroller.removeEventListener('scroll', this.onScroll);
		this.resize!.disconnect();
		this.removeStandIns();
		cancelAnimationFrame(this.pendingFrame);
		this.resize = null;
		this.scroller = null;
		this.range = null;
		this.pending = null;
		this.queued.clear();
	}

	/**
	 * Reads `getCount` again, as after rows were added or removed, and reports the range.
	 *
	 * @remarks
	 * Measured sizes are kept by index for the items that remain, so after an insert or a reorder the rendered rows
	 * should be measured again. Does nothing before `attach()` or after `destroy()`.
	 */
	refresh(): void {
		if (!this.scroller) {
			return;
		}
		this.removeStandIns();
		cancelAnimationFrame(this.pendingFrame);
		this.pending = null;
		this.range = null;
		this.layout();
		this.update(true);
	}

	/**
	 * Uses the size of `element` along the axis for the item at `index`.
	 *
	 * @remarks
	 * Call it for each row the component renders from `onRange`. The new offsets are reported in a microtask, so
	 * measuring from `onRange` does not call `onRange` again before it returns. The controller does not observe the
	 * rows; when the viewport changes size it reports the range again, so the rows are rendered and measured again.
	 * An element with no layout box, such as one inside a `display: none` panel, keeps the estimate. Does nothing
	 * before `attach()` or after `destroy()`.
	 */
	measure(index: number, element: Element): void {
		if (!this.scroller || element.getClientRects().length === 0) {
			return;
		}
		const rect = element.getBoundingClientRect();
		this.queue(index, this.config.horizontal ? rect.width : rect.height);
	}

	/**
	 * Scrolls the item at `index` to where `align` says. Default `auto`.
	 *
	 * @remarks Does nothing before `attach()` or after `destroy()`.
	 */
	scrollToIndex(
		index: number,
		{ align = 'auto', behavior = 'auto' }: { align?: VirtualAlign; behavior?: ScrollBehavior } = {},
	): void {
		if (!this.scroller) {
			return;
		}
		const view = this.view();
		const item = this.item(index);
		const offset = alignVirtualOffset(item, align, view, this.total());
		cancelAnimationFrame(this.pendingFrame);
		this.pending = null;
		if (offset === view.start) {
			return;
		}
		this.scrollToOffset(offset, behavior);
		if (behavior !== 'smooth') {
			this.pending = {
				index,
				align: align !== 'auto' ? align : item.start < view.start ? 'start' : 'end',
				auto: align === 'auto',
			};
			this.pendingFrame = requestAnimationFrame(() => {
				this.pendingFrame = requestAnimationFrame(() => (this.pending = null));
			});
		}
		this.update();
	}

	private readonly onScroll = (): void => {
		if (this.pending && this.view().start !== this.expectedOffset) {
			this.pending = null;
		}
		this.update();
	};

	/** Reports the range again, forced, when the viewport changed size, since rows may wrap differently. */
	private onResize(): void {
		const { clientWidth: width, clientHeight: height } = this.scroller!;
		if (width === this.viewportSize.width && height === this.viewportSize.height) {
			return;
		}
		this.viewportSize = { width, height };
		this.update(true);
	}

	private readonly onBeforeMatch = (event: Event): void => {
		const standIn = event.target as HTMLElement;
		const index = this.standInIndex.get(standIn);
		if (index === undefined) {
			return;
		}
		const { start, size } = this.item(index);
		standIn.style.insetBlockStart = this.config.horizontal ? '0' : `${start}px`;
		standIn.style.insetInlineStart = this.config.horizontal ? `${start}px` : '0';
		standIn.style[this.config.horizontal ? 'width' : 'height'] = `${size}px`;
		this.revealing = index;
		this.scrollToIndex(index, { align: 'center' });
		requestAnimationFrame(() => {
			this.revealing = -1;
			standIn.setAttribute('hidden', this.standInHidden(index));
		});
	};

	private layout(): void {
		const count = this.config.getCount();
		for (const index of this.measured.keys()) {
			if (index >= count) {
				this.measured.delete(index);
			}
		}
		this.sizes = Array.from(
			{ length: count },
			(_, index) => this.measured.get(index) ?? this.config.estimate(index),
		);
		this.offsets = virtualOffsets(this.sizes);
		if (this.config.findable) {
			this.addStandIns(this.config.findable, count);
		}
	}

	private queue(index: number, size: number): void {
		this.queued.set(index, size);
		if (!this.flushQueued) {
			this.flushQueued = true;
			queueMicrotask(() => this.flush());
		}
	}

	/**
	 * Applies the queued measurements, keeps the rows in view in place, and reports the range with new offsets.
	 *
	 * @remarks
	 * Only items that end above the viewport shift the scroll position; one the viewport starts inside grows below
	 * the part in view. The range is reported before the scroll correction, so the component sizes its spacer to the
	 * new total first and the browser does not clamp the correction to the old one. `onRange` may destroy the
	 * controller, which cancels the correction.
	 */
	private flush(): void {
		this.flushQueued = false;
		if (!this.scroller) {
			return;
		}
		const viewStart = this.view().start;
		let first = this.sizes.length;
		let shiftAbove = 0;
		for (const [index, size] of this.queued) {
			const previous = this.sizes[index];
			if (previous === undefined || previous === size) {
				continue;
			}
			if (this.offsets[index + 1]! <= viewStart) {
				shiftAbove += size - previous;
			}
			this.sizes[index] = size;
			this.measured.set(index, size);
			first = Math.min(first, index);
		}
		this.queued.clear();
		if (first === this.sizes.length) {
			return;
		}
		for (let index = first; index < this.sizes.length; index += 1) {
			this.offsets[index + 1] = this.offsets[index]! + this.sizes[index]!;
		}
		let target: number | null = null;
		if (this.pending) {
			const item = this.item(this.pending.index);
			const view = this.view();
			const align = this.pending.auto && item.size > view.size ? 'start' : this.pending.align;
			target = alignVirtualOffset(item, align, view, this.total());
		} else if (shiftAbove !== 0) {
			target = viewStart + shiftAbove;
		}
		this.update(true);
		if (target !== null && this.scroller) {
			this.scrollToOffset(target, 'instant');
			this.update();
		}
	}

	private update(force = false): void {
		const { start, end } = findVirtualRange(this.offsets, this.view(), this.config.overscan ?? DEFAULT_OVERSCAN);
		const previous = this.range;
		if (!force && previous && previous.start === start && previous.end === end) {
			return;
		}
		this.range = { start, end };
		this.syncStandIns(previous, this.range);
		const items: VirtualItem[] = [];
		for (let index = start; index < end; index += 1) {
			items.push(this.item(index));
		}
		this.config.onRange({ start, end, items, total: this.total() });
	}

	private item(index: number): VirtualItem {
		return { index, start: this.offsets[index]!, size: this.sizes[index]! };
	}

	private total(): number {
		return this.offsets[this.sizes.length]!;
	}

	private view(): VirtualView {
		const scroller = this.scroller!;
		return this.config.horizontal
			? { start: scroller.scrollLeft * this.direction, size: scroller.clientWidth }
			: { start: scroller.scrollTop, size: scroller.clientHeight };
	}

	private scrollToOffset(offset: number, behavior: ScrollBehavior): void {
		const scroller = this.scroller!;
		if (this.config.horizontal) {
			scroller.scrollTo({ left: offset * this.direction, behavior });
		} else {
			scroller.scrollTo({ top: offset, behavior });
		}
		this.expectedOffset = this.view().start;
	}

	private addStandIns(findable: VirtualFindable, count: number): void {
		this.layer = findable.getLayer();
		this.layer.addEventListener('beforematch', this.onBeforeMatch);
		const fragment = document.createDocumentFragment();
		for (let index = 0; index < count; index += 1) {
			const standIn = document.createElement('div');
			standIn.setAttribute('hidden', 'until-found');
			standIn.style.position = 'absolute';
			standIn.style.insetBlockStart = '0';
			standIn.style.insetInlineStart = '0';
			standIn.textContent = findable.text(index);
			this.standIns.push(standIn);
			this.standInIndex.set(standIn, index);
			fragment.append(standIn);
		}
		this.layer.append(fragment);
	}

	private removeStandIns(): void {
		if (!this.layer) {
			return;
		}
		this.layer.removeEventListener('beforematch', this.onBeforeMatch);
		this.standIns.forEach((standIn) => standIn.remove());
		this.standIns = [];
		this.standInIndex.clear();
		this.layer = null;
	}

	/** Hides the stand-ins of the rows that entered the range and makes findable those of the rows that left it. */
	private syncStandIns(previous: { start: number; end: number } | null, next: { start: number; end: number }): void {
		if (this.standIns.length === 0) {
			return;
		}
		if (previous) {
			for (let index = previous.start; index < previous.end; index += 1) {
				if (index !== this.revealing) {
					this.standIns[index]!.setAttribute('hidden', this.standInHidden(index));
				}
			}
		}
		for (let index = next.start; index < next.end; index += 1) {
			if (index !== this.revealing) {
				this.standIns[index]!.setAttribute('hidden', '');
			}
		}
	}

	/** The `hidden` value of a stand-in: empty while its row is rendered, so find in page skips it. */
	private standInHidden(index: number): string {
		const range = this.range;
		return range !== null && index >= range.start && index < range.end ? '' : 'until-found';
	}
}

/**
 * Creates a `VirtualizerController` that attaches when `host` connects and is destroyed when it disconnects.
 *
 * @example
 * ```ts
 * // in a RadiantElement subclass
 * private readonly virtualizer = createVirtualizerController(this, {
 *   getScroller: () => this.scroller,
 *   getCount: () => this.rows.length,
 *   estimate: () => 32,
 *   onRange: (range) => this.renderRange(range),
 * });
 * ```
 */
export function createVirtualizerController(
	host: ControllerHost,
	config: VirtualizerControllerConfig,
): VirtualizerController {
	return bindController(host, new VirtualizerController(config));
}
