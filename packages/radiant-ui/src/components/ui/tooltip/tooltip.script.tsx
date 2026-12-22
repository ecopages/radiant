import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, bindTo, customElement, onEvent, onUpdated, prop, ref } from '@ecopages/radiant';
import { createDismissController } from '../../../controllers/dismiss-controller';
import { findFirstFocusableCandidate } from '../../../controllers/focusable-elements';
import { uniqueId } from '@/lib/unique-id';
import { applyFloatingPosition, attachFloating } from '../../../controllers/floating-position';
import { replaceDescribedByIds } from '../shared/described-by';
import type { RuiPlacement } from '../../../controllers/placement';

export type RuiTooltipProps = {
	/** Accessible description shown in the tooltip. */
	content?: string;
	/** Placement of the tooltip surface relative to its anchor. Default: `top`. */
	placement?: RuiPlacement;
	/** Delay in ms before showing on hover/focus. Default: `200`. */
	delay?: number;
};

const TOOLTIP_GAP = 8;

/**
 * `<rui-tooltip>` — popup that describes a trigger on hover or focus.
 *
 * View-owned Shell: the host has no `render()` tree. `RuiTooltip` (or your own markup)
 * stamps the trigger and surface in light DOM and the host queries them.
 *
 * Implements the WAI-ARIA APG Tooltip pattern: the popup has `role="tooltip"`
 * and the focusable trigger references it with `aria-describedby`. The tooltip
 * itself never receives focus.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-ref="trigger"]` — trigger wrapper. Host listens for `focusin` / `focusout` here.
 * - `[data-ref="tooltip"]` — tooltip surface (`role="tooltip"`). Host assigns `id`, toggles `hidden`,
 *   and positions the floating layer when open.
 *
 * Per trigger:
 * - First focusable descendant inside `[data-ref="trigger"]` (or the wrapper) receives
 *   the surface's id in `aria-describedby`, beside the ids it already lists.
 *
 * Host writes:
 * - `content` attribute — replaces the `[data-ref="tooltip"]` text, including when omitted (empty).
 *   Set it on custom markup instead of hand-writing the surface text.
 *
 * Do not set `id` or `hidden` on the surface — the host owns those.
 *
 * Nested hosts: none.
 *
 * Event wiring:
 * - Bubbling events (`focusin` / `focusout`, document `keydown`) use `@onEvent`.
 * - `pointerenter` / `pointerleave` do not bubble, so they use `@onEvent({ host: true })`.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/
 *
 * @element rui-tooltip
 * @attr {string} content - Accessible description shown in the tooltip.
 * @attr {string} placement - Placement of the tooltip surface relative to its anchor. Default: `top`.
 * @attr {number} delay - Delay in ms before showing on hover/focus. Default: `200`.
 *
 * @cssprop --rui-tooltip-max-width - Surface max inline size. Default: `20rem`.
 * @cssprop --rui-tooltip-padding-x - Surface inline padding. Default: `--space-2`.
 * @cssprop --rui-tooltip-padding-y - Surface block padding. Default: `--space-1`.
 * @cssprop --rui-tooltip-radius - Surface corner radius. Default: `--radius-container`.
 * @cssprop --rui-tooltip-surface - Surface fill. Default: `--on-background`.
 * @cssprop --rui-tooltip-color - Surface text. Default: `--background`.
 * @cssprop --rui-tooltip-shadow - Surface shadow. Default: `--shadow-overlay`.
 */
@customElement('rui-tooltip')
export class RuiTooltip extends RadiantElement {
	declare readonly [JSX_PROPS]?: RuiTooltipProps;

	@bindTo({ ref: 'tooltip', text: true })
	@prop({ type: String, defaultValue: '' })
	content: string;
	@prop({ type: String, defaultValue: 'top' }) placement: RuiPlacement;
	@prop({ type: Number, defaultValue: 200 }) delay: number;

	@ref('trigger') triggerTarget: HTMLElement | null;
	@ref('tooltip') tooltipTarget: HTMLElement | null;

	/**
	 * Plain (non-reactive) field, not a JSX binding target: `hidden` is toggled
	 * imperatively in `setOpen()` rather than bound, since it flips on every
	 * hover/focus in/out — high-frequency enough that a plain synchronous DOM
	 * write is preferable to routing it through the reactive binding system.
	 */
	private open = false;

	private showTimer: ReturnType<typeof setTimeout> | null = null;
	private hideTimer: ReturnType<typeof setTimeout> | null = null;
	private readonly tooltipId = uniqueId('rui-tooltip');
	private describedEl: HTMLElement | null = null;
	private cleanupFloating: (() => void) | null = null;

	/**
	 * @remarks
	 * Escape goes through `DismissController` so an open tooltip is the top-most layer: inside a dialog or popover
	 * the first Escape hides the tooltip and the next one closes the surface around it.
	 */
	constructor() {
		super();
		createDismissController(this, {
			getSurface: () => this.tooltipTarget,
			getOpen: () => this.open,
			onDismiss: (_reason, event) => {
				event.preventDefault();
				this.setOpen(false);
			},
			triggers: ['escape'],
		});
	}

	protected override onConnected(): void {
		this.wireTrigger();
	}

	override disconnectedCallback(): void {
		this.clearTimers();
		this.teardownFloating();
		this.describeAnchor(null);
		super.disconnectedCallback();
	}

	private clearTimers(): void {
		if (this.showTimer) clearTimeout(this.showTimer);
		if (this.hideTimer) clearTimeout(this.hideTimer);
		this.showTimer = null;
		this.hideTimer = null;
	}

	private teardownFloating(): void {
		this.cleanupFloating?.();
		this.cleanupFloating = null;
	}

	private getAnchor(): HTMLElement {
		return findFirstFocusableCandidate(this) ?? this;
	}

	/** @remarks Runs again on every show, because an app that changes the anchor's `aria-describedby` drops the id. */
	private wireTrigger(): void {
		this.describeAnchor(this.getAnchor());
		if (this.tooltipTarget) this.tooltipTarget.id = this.tooltipId;
	}

	/**
	 * Moves the tooltip's id to `next`, and leaves every other id the elements list.
	 *
	 * @remarks In server markup the anchor lists the id the server gave the surface, which this one replaces.
	 */
	private describeAnchor(next: HTMLElement | null): void {
		const owns = (id: string) => id === this.tooltipId || id === this.tooltipTarget?.id;
		if (this.describedEl && this.describedEl !== next) {
			replaceDescribedByIds(this.describedEl, owns, []);
		}
		if (next) {
			replaceDescribedByIds(next, owns, [this.tooltipId]);
		}
		this.describedEl = next;
	}

	private attachFloating(): void {
		if (!this.tooltipTarget) return;
		this.teardownFloating();
		this.cleanupFloating = attachFloating({
			anchor: this.getAnchor(),
			floating: this.tooltipTarget,
			getPlacement: () => this.placement,
			gap: TOOLTIP_GAP,
		});
	}

	@onUpdated(['content', 'placement'])
	onDescribedPropsUpdated(): void {
		this.wireTrigger();
		if (this.open && this.tooltipTarget) {
			applyFloatingPosition(this.getAnchor(), this.tooltipTarget, this.placement, TOOLTIP_GAP);
		}
	}

	private setOpen(next: boolean): void {
		this.clearTimers();
		this.open = next;
		if (!this.tooltipTarget) return;
		this.tooltipTarget.hidden = !next;

		if (next) {
			this.wireTrigger();
			this.attachFloating();
		} else {
			this.teardownFloating();
		}
	}

	private scheduleShow(): void {
		this.clearTimers();
		if (this.delay <= 0) {
			this.setOpen(true);
			return;
		}
		this.showTimer = setTimeout(() => this.setOpen(true), this.delay);
	}

	private scheduleHide(): void {
		this.clearTimers();
		this.hideTimer = setTimeout(() => this.setOpen(false), 80);
	}

	@onEvent({ type: 'focusin', ref: 'trigger' })
	onFocusIn(): void {
		this.scheduleShow();
	}

	@onEvent({ type: 'focusout', ref: 'trigger' })
	onFocusOut(event: FocusEvent): void {
		const next = event.relatedTarget as Node | null;
		if (next && this.contains(next)) return;
		this.scheduleHide();
	}

	@onEvent({ host: true, type: 'pointerenter' })
	onPointerEnter(): void {
		this.scheduleShow();
	}

	@onEvent({ host: true, type: 'pointerleave' })
	onPointerLeave(): void {
		if (!this.triggerTarget?.matches(':focus-visible, :has(:focus-visible)')) {
			this.scheduleHide();
		}
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-tooltip': RuiTooltip;
	}
}
