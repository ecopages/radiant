import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, bindTo, customElement, event, onEvent, onUpdated, prop, ref } from '@ecopages/radiant';
import type { EventEmitter } from '@ecopages/radiant/tools/event-emitter';
import { createPointerDragController } from '../../../controllers/pointer-drag-controller';
import { emitDragEnd, emitDragStart } from '@/lib/drag-events';
import { isRtl, logicalArrowKey } from '../../../controllers/direction';

export type RuiWindowSplitterProps = {
	/** Primary pane size as a percentage. Default: `50`. */
	value?: number;
	/** Orientation of the split. Default: `horizontal` (left/right panes). */
	orientation?: 'horizontal' | 'vertical';
	label?: string;
};

export type RuiWindowSplitterChangeDetail = { value: number };

export type { RuiDragEndDetail, RuiDragStartDetail } from '@/lib/drag-events';

/** Minimum primary pane size as a percentage. */
export const WINDOW_SPLITTER_MIN = 20;

/** Maximum primary pane size as a percentage. */
export const WINDOW_SPLITTER_MAX = 80;

const WINDOW_SPLITTER_DEFAULT = 50;

/**
 * @remarks Non-finite input (for example `value="abc"`) falls back to {@link WINDOW_SPLITTER_DEFAULT}.
 */
function clampSplitterValue(value: number): number {
	const finite = Number.isFinite(value) ? value : WINDOW_SPLITTER_DEFAULT;
	return Math.min(WINDOW_SPLITTER_MAX, Math.max(WINDOW_SPLITTER_MIN, finite));
}

function isHorizontalSplit(orientation: string): boolean {
	return orientation !== 'vertical';
}

/**
 * `<rui-window-splitter>` — movable separator between two panes.
 *
 * The custom element is a behavior host: it does not render the composed tree.
 * Import the script and place light-DOM children that match the contract below,
 * or use the `RuiWindowSplitter` view helper which stamps the same targets.
 *
 * Implements the APG Window Splitter pattern with a focusable separator that
 * adjusts pane size via arrow keys and pointer drag.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-ref="root"]` — layout root. Host toggles `rui-window-splitter--horizontal` /
 *   `rui-window-splitter--vertical` from `orientation`.
 * - `[data-ref="primary"]` — first pane. Host sets inline `width` or `height` from `value` (clamped 20–80).
 * - `[data-ref="separator"]` — draggable handle. Host sets `aria-orientation`, `aria-valuenow`,
 *   and `aria-label`. The view seeds `role="separator"`, `tabIndex="0"`, `aria-valuemin`, and `aria-valuemax`.
 * - `[data-ref="secondary"]` — second pane (sibling after the separator; not queried directly).
 *
 * Do not set `aria-valuenow`, `aria-orientation`, or primary pane `width` / `height` — the host owns those.
 *
 * Nested hosts: none.
 *
 * @summary Resizable two-pane split with keyboard and pointer control.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/
 *
 * @element rui-window-splitter
 *
 * @attr {number} value - Primary pane size as a percentage (clamped 20–80). Default: `50`.
 * @attr {('horizontal'|'vertical')} orientation - Split axis. Default: `horizontal`.
 * @attr {string} label - Accessible name for the separator. Default: `Split view`.
 *
 * @fires rui-splitter-change - Emitted with `{ value }` when the separator moves.
 * @fires rui-drag-start - Emitted when a press on the separator starts a pointer drag, before the first move applies.
 *   A bubbling, composed `CustomEvent`; `detail` is `{ pointerId, value }` with the splitter value before the drag
 *   (`RuiDragStartDetail<number>`). Keyboard moves fire no drag event.
 * @fires rui-drag-end - Emitted once per pointer drag from the drag controller. A bubbling, composed `CustomEvent`;
 *   `detail` is `{ pointerId, reason, before, value }` (`RuiDragEndDetail<number>`), where `reason` is `release`,
 *   `cancel` or `destroy` (the host disconnected mid-drag), `before` is the value at `rui-drag-start` and `value` the
 *   value the splitter holds as the drag ends. A `cancel` keeps the dragged value.
 *
 * @remarks
 * Minimum tree: `[data-ref="root"]` > primary + separator + secondary. BEM classes live on the view.
 */
@customElement('rui-window-splitter')
export class RuiWindowSplitter extends RadiantElement {
	declare readonly [JSX_PROPS]?: RuiWindowSplitterProps;

	@prop({ type: Number, reflect: true, defaultValue: WINDOW_SPLITTER_DEFAULT })
	@bindTo({ ref: 'separator', attr: 'aria-valuenow' })
	value: number;

	@prop({ type: String, defaultValue: 'horizontal' })
	@bindTo({
		ref: 'separator',
		attr: 'aria-orientation',
		map: (orientation) => (isHorizontalSplit(orientation) ? 'vertical' : 'horizontal'),
	})
	orientation: NonNullable<RuiWindowSplitterProps['orientation']>;

	@prop({ type: String, defaultValue: 'Split view' })
	@bindTo({ ref: 'separator', attr: 'aria-label' })
	label: string;

	@ref('primary') primaryTarget: HTMLElement | null;
	@ref('separator') separatorTarget: HTMLElement | null;

	@event({ name: 'rui-splitter-change', bubbles: true, composed: true })
	changeEvent: EventEmitter<RuiWindowSplitterChangeDetail>;

	private dragStartValue = WINDOW_SPLITTER_DEFAULT;

	constructor() {
		super();
		createPointerDragController(this, {
			getTarget: (): HTMLElement => this,
			getHandle: () => this.separatorTarget,
			onStart: ({ pointerId }) => {
				this.dragStartValue = this.value;
				emitDragStart(this, { pointerId, value: this.value });
			},
			onMove: ({ x, y }) => this.dragTo(x, y),
			onEnd: ({ pointerId, reason }) =>
				emitDragEnd(this, { pointerId, reason, before: this.dragStartValue, value: this.value }),
		});
	}

	protected override onConnected(): void {
		this.clampValue();
		this.syncSeparatorPresentation();
		this.applySize();
	}

	@onUpdated(['value', 'orientation'])
	onPropsUpdated(): void {
		if (this.clampValue()) {
			return;
		}
		this.syncSeparatorPresentation();
		this.applySize();
	}

	/**
	 * Writes the clamped value back so the property, the reflected attribute and
	 * `aria-valuenow` agree.
	 *
	 * @remarks Returns true when it rewrote `value`. That write triggers `onPropsUpdated`
	 * again with an in-range value, which does the sync, so there is no update loop.
	 */
	private clampValue(): boolean {
		const clamped = clampSplitterValue(this.value);
		if (clamped === this.value) {
			return false;
		}
		this.value = clamped;
		return true;
	}

	private syncSeparatorPresentation(): void {
		const root = this.querySelector<HTMLElement>('[data-ref="root"]');
		if (!root) {
			return;
		}

		const horizontal = isHorizontalSplit(this.orientation);
		root.classList.toggle('rui-window-splitter--horizontal', horizontal);
		root.classList.toggle('rui-window-splitter--vertical', !horizontal);
	}

	private applySize(): void {
		if (!this.primaryTarget) return;
		const size = `${clampSplitterValue(this.value)}%`;
		if (this.orientation === 'vertical') {
			this.primaryTarget.style.height = size;
			this.primaryTarget.style.width = '';
		} else {
			this.primaryTarget.style.width = size;
			this.primaryTarget.style.height = '';
		}
	}

	@onEvent({ ref: 'separator', type: 'keydown' })
	onKeydown(event: KeyboardEvent): void {
		const delta = event.shiftKey ? 10 : 2;
		const horizontal = isHorizontalSplit(this.orientation);
		const key = logicalArrowKey(event.key, this);
		if ((horizontal && key === 'ArrowLeft') || (!horizontal && key === 'ArrowUp')) {
			event.preventDefault();
			this.updateValue(clampSplitterValue(this.value - delta));
		} else if ((horizontal && key === 'ArrowRight') || (!horizontal && key === 'ArrowDown')) {
			event.preventDefault();
			this.updateValue(clampSplitterValue(this.value + delta));
		} else if (event.key === 'Home') {
			event.preventDefault();
			this.updateValue(WINDOW_SPLITTER_MIN);
		} else if (event.key === 'End') {
			event.preventDefault();
			this.updateValue(WINDOW_SPLITTER_MAX);
		}
	}

	private updateValue(next: number): void {
		if (next === this.value) return;
		this.value = next;
		this.changeEvent.emit({ value: next });
	}

	private dragTo(x: number, y: number): void {
		const rect = this.getBoundingClientRect();
		if (this.orientation === 'vertical') {
			this.updateValue(clampSplitterValue(((y - rect.top) / rect.height) * 100));
		} else {
			const offset = isRtl(this) ? rect.right - x : x - rect.left;
			this.updateValue(clampSplitterValue((offset / rect.width) * 100));
		}
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-window-splitter': RuiWindowSplitter;
	}
}
