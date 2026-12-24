import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, bindTo, customElement, onUpdated, prop, ref } from '@ecopages/radiant';
import { createDismissController } from '../../../controllers/dismiss-controller';
import { findFirstFocusableCandidate } from '../../../controllers/focusable-elements';
import { uniqueId } from '@/lib/unique-id';
import { createHoverIntentController } from '../../../controllers/hover-intent-controller';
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
	/** Delay in ms before hiding after the pointer or focus leaves. Default: `80`. */
	closeDelay?: number;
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
 * - `[data-ref="trigger"]` — trigger wrapper.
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
 * Hover and focus timing comes from `HoverIntentController`, on the host.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/
 *
 * @element rui-tooltip
 * @attr {string} content - Accessible description shown in the tooltip.
 * @attr {string} placement - Placement of the tooltip surface relative to its anchor. Default: `top`.
 * @attr {number} delay - Delay in ms before showing on hover/focus. Default: `200`.
 * @attr {number} close-delay - Delay in ms before hiding after the pointer or focus leaves. Default: `80`.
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
	@prop({ type: Number, defaultValue: 80 }) closeDelay: number;

	@ref('tooltip') tooltipTarget: HTMLElement | null;

	/**
	 * Plain (non-reactive) field, not a JSX binding target: `hidden` is toggled
	 * imperatively in `setOpen()` rather than bound, since it flips on every
	 * hover/focus in/out — high-frequency enough that a plain synchronous DOM
	 * write is preferable to routing it through the reactive binding system.
	 */
	private open = false;

	private readonly hover = createHoverIntentController(this, {
		getTarget: () => this,
		getSurface: () => this.tooltipTarget,
		getOpenTrigger: () => (this.open ? this : null),
		getDelay: () => this.delay,
		getCloseDelay: () => this.closeDelay,
		onOpen: () => this.setOpen(true),
		onClose: () => this.setOpen(false),
	});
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
		this.teardownFloating();
		this.describeAnchor(null);
		super.disconnectedCallback();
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
		this.hover.cancel();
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
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-tooltip': RuiTooltip;
	}
}
