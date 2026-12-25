import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, bound, customElement, event, onEvent, onUpdated, prop, ref } from '@ecopages/radiant';
import { isServer } from '@ecopages/radiant/is-server';
import type { EventEmitter } from '@ecopages/radiant/tools/event-emitter';
import { needsUniqueId, uniqueId } from '@/lib/unique-id';
import type { DismissReason } from '../../../controllers/dismiss-controller';
import { createEventListenerController } from '../../../controllers/event-listener-controller';
import { createMutationController } from '../../../controllers/mutation-controller';
import { createPopoverController } from '../../../controllers/popover-controller';
import type { RuiPlacement } from '../../../controllers/placement';
import {
	portalContainerPropOptions,
	resolvePortalContainer,
	type RuiPortalContainer,
} from '../shared/portal-container';

/** Records on the surface the anchor id the host put in its `aria-labelledby`, which may come with server markup. */
const LABELLED_BY_ATTR = 'data-rui-popover-labelled-by';

export type RuiPopoverOpenChangeDetail = {
	open: boolean;
};

export type RuiPopoverProps = {
	/** Whether the popover is open (controlled). */
	open?: boolean;
	/** Placement relative to the anchor. Default: `bottom`. */
	placement?: RuiPlacement;
	/** Teleport the surface to `document.body`, or into the nearest modal surface that holds the anchor. Default: `true`. */
	portal?: boolean;
	/** CSS selector of the element a portaled surface goes to instead of `document.body`, resolved when it opens. */
	portalContainer?: string;
	/** Match the anchor width (dropdown menus). Default: `false`. */
	matchAnchorWidth?: boolean;
	/** Gap between anchor and surface in px. Default: `8`. */
	offset?: number;
	/**
	 * CSS selector for an external anchor when not using `[data-popover-trigger]` or
	 * `rui-popover-trigger`.
	 */
	anchor?: string;
	/** Surface variant. `listbox` strips padding for embedded listboxes. */
	variant?: 'default' | 'listbox';
};

/**
 * `<rui-popover>` — floating overlay positioned relative to an anchor.
 *
 * The custom element is a behavior host: it does not render the composed tree.
 * Import the script and place light-DOM children that match the contract below,
 * or use the `RuiPopover` view helpers which stamp the same targets.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-ref="host"]` — anchor + surface wrapper. Focus-out on this node can dismiss when open.
 * - `[data-ref="surface"]` — floating panel. Host assigns `id` and coordinates portal positioning.
 *   The view seeds `role="dialog"`. Host names a dialog surface after the anchor with `aria-labelledby`, unless it has
 *   an `aria-label` or `aria-labelledby` of its own, and takes its reference back when an `aria-label` appears later.
 *
 * Anchor (one of):
 * - `[data-popover-trigger]` — inside this host, inside a parent `rui-popover-trigger`, or resolved
 *   via the `anchor` attribute (CSS selector). Host sets `aria-haspopup="dialog"`, `aria-controls` and `aria-expanded` on the
 *   resolved focusable anchor (first `button`, link, input, or `[role="button"]` inside the trigger).
 *
 * Optional:
 * - Parent `rui-popover-trigger` — when nested, the trigger is read from that host's `[data-popover-trigger]`.
 *
 * Nested hosts: `rui-popover-trigger` (coordinates open state; see that element's contract).
 *
 * @element rui-popover
 * @attr {boolean} open - Whether the popover is open (controlled). Default: `false`.
 * @attr {string} placement - Placement relative to the anchor. Default: `bottom`.
 * @attr {boolean} portal - Teleport the surface to `document.body`, or into the nearest modal surface (`[aria-modal="true"]` or an open modal `<dialog>`) that holds the anchor. Default: `true`.
 * @attr {string} portal-container - CSS selector of the element a portaled surface goes to instead of `document.body`, resolved each time it opens. The `portalContainer` property also takes an element or a function that returns one.
 * @attr {boolean} match-anchor-width - Match the anchor width (dropdown menus). Default: `false`.
 * @attr {number} offset - Gap between anchor and surface in px. Default: `8`.
 * @attr {string} anchor - CSS selector for an external anchor when not using `[data-popover-trigger]`.
 * @attr {('default'|'listbox')} variant - Surface variant; `listbox` strips padding. Default: `default`.
 * @fires rui-open-change - Emitted when open state changes; `detail.open`.
 *
 * @cssprop --rui-popover-radius - Panel corner radius. Default: `--radius-container`. Override on `.rui-popover`.
 * @cssprop --rui-popover-surface - Panel fill. Default: `--background`.
 * @cssprop --rui-popover-border-color - Panel border. Default: `--border`.
 * @cssprop --rui-popover-shadow - Panel shadow. Default: `--shadow-overlay`.
 *
 * @remarks
 * `setOpen(next, emit?)` toggles open state. With `anchor` and no `[data-popover-trigger]`, the host
 * toggles open on anchor click. Minimum inline-trigger tree: `[data-ref="host"]` >
 * `[data-popover-trigger]` + `[data-ref="surface"]`. BEM classes live on the view; the host never queries them.
 */
@customElement('rui-popover')
export class RuiPopover extends RadiantElement {
	declare readonly [JSX_PROPS]?: RuiPopoverProps;

	@prop({ type: Boolean, reflect: true, defaultValue: false }) open: boolean;
	@prop({ type: String, defaultValue: 'bottom' }) placement: RuiPlacement;
	@prop({ type: Boolean, defaultValue: true }) portal: boolean;
	@prop(portalContainerPropOptions) portalContainer: RuiPortalContainer | null;
	@prop({ type: Boolean, defaultValue: false }) matchAnchorWidth: boolean;
	@prop({ type: Number, defaultValue: 8 }) offset: number;
	@prop({ type: String, defaultValue: '' }) anchor: string;
	@prop({ type: String, defaultValue: 'default' }) variant: 'default' | 'listbox';

	@ref('surface') surfaceTarget: HTMLElement | null;
	@ref('host') hostTarget: HTMLElement | null;

	@event({ name: 'rui-open-change', bubbles: true, composed: true })
	openChangeEvent: EventEmitter<RuiPopoverOpenChangeDetail>;

	private readonly surfaceId = uniqueId('rui-popover');
	private describedAnchor: HTMLElement | null = null;
	private setHaspopup = false;
	private readonly controller = createPopoverController(this, {
		getAnchor: () => this.getAnchorElement(),
		getFloating: () => this.surfaceTarget,
		getOpen: () => this.open,
		getPlacement: () => this.placement,
		getPortalContainer: () => resolvePortalContainer(this.portalContainer),
		onDismiss: (reason, event) => this.dismiss(reason, event),
	});
	/** An `aria-label` can reach the surface after the host named it, which `aria-labelledby` would override. */
	private readonly labelObserver = createMutationController(this, {
		getTarget: () => (isServer ? null : this.controller.getFloatingElement()),
		options: { attributeFilter: ['aria-label'] },
		onMutate: () => this.syncPopover(),
	});
	/**
	 * @remarks
	 * An `anchor` selector can match an element outside this host that a re-render replaces, so the match is made
	 * on `document` at event time. The listener captures, so an anchor handler that calls `stopPropagation()`, such
	 * as a button inside a clickable row, still toggles the popover.
	 */
	constructor() {
		super();
		this.registerCleanupCallback(() => this.clearAnchorAria());
		createEventListenerController(this, {
			getTarget: () => document,
			type: 'click',
			options: { capture: true },
			listener: (event) => {
				if (this.usesExternalAnchor() && this.getAnchorElement()?.contains(event.target as Node)) {
					this.setOpen(!this.open);
				}
			},
		});
	}

	protected override onConnected(): void {
		this.syncPopover();
	}

	/**
	 * Takes `aria-controls` and `aria-expanded` back off the anchor the host described, and `aria-haspopup` only when
	 * the host added it, so an anchor that declares its own keeps it.
	 */
	private clearAnchorAria(): void {
		this.describedAnchor?.removeAttribute('aria-controls');
		this.describedAnchor?.removeAttribute('aria-expanded');
		if (this.setHaspopup) {
			this.describedAnchor?.removeAttribute('aria-haspopup');
		}
		this.describedAnchor = null;
		this.setHaspopup = false;
	}

	private getAnchorElement(): HTMLElement | null {
		const triggerHost = this.closest('rui-popover-trigger');
		const triggerFromHost = triggerHost?.querySelector<HTMLElement>('[data-popover-trigger]');
		if (triggerFromHost instanceof HTMLElement) {
			return resolvePopoverAnchor(triggerFromHost);
		}

		const slottedTrigger = this.querySelector<HTMLElement>('[data-popover-trigger]');
		if (slottedTrigger instanceof HTMLElement) {
			return resolvePopoverAnchor(slottedTrigger);
		}

		const selector = this.anchor.trim();
		if (selector) {
			const external = document.querySelector(selector);
			if (external instanceof HTMLElement) {
				return resolvePopoverAnchor(external);
			}
		}

		return null;
	}

	/**
	 * Names a `role="dialog"` surface after its anchor.
	 *
	 * @remarks A surface with a name of its own keeps it: only the reference this host wrote is replaced, or removed
	 * for an `aria-label` or when there is no anchor left.
	 */
	private nameSurface(surface: HTMLElement, anchor: HTMLElement | null): void {
		const labelledBy = surface.getAttribute('aria-labelledby');
		const written = labelledBy !== null && labelledBy === surface.getAttribute(LABELLED_BY_ATTR);
		if (!anchor || surface.hasAttribute('aria-label')) {
			if (written) {
				surface.removeAttribute('aria-labelledby');
			}
			return;
		}
		if (surface.getAttribute('role') !== 'dialog' || (labelledBy !== null && !written)) {
			return;
		}
		if (needsUniqueId(anchor)) {
			anchor.id = uniqueId('rui-popover-anchor');
		}
		surface.setAttribute(LABELLED_BY_ATTR, anchor.id);
		surface.setAttribute('aria-labelledby', anchor.id);
	}

	@bound
	@onUpdated(['open', 'placement', 'portal', 'matchAnchorWidth', 'offset', 'anchor'])
	syncPopover(): void {
		const anchor = this.getAnchorElement();
		const surface = this.controller.getFloatingElement();

		if (surface) {
			surface.id = this.surfaceId;
			this.labelObserver.attach();
		}
		if (anchor !== this.describedAnchor) {
			this.clearAnchorAria();
		}
		if (anchor) {
			if (!anchor.hasAttribute('aria-haspopup')) {
				anchor.setAttribute('aria-haspopup', 'dialog');
				this.setHaspopup = true;
			}
			this.describedAnchor = anchor;
			anchor.setAttribute('aria-controls', this.surfaceId);
			anchor.setAttribute('aria-expanded', String(this.open));
		}
		if (surface) {
			this.nameSurface(surface, anchor);
		}

		this.controller.updateConfig({
			gap: this.offset,
			portal: this.portal,
			matchAnchorWidth: this.matchAnchorWidth,
		});
		this.controller.sync();
	}

	setOpen(next: boolean, emit = true): void {
		if (this.open === next) {
			this.syncPopover();
			return;
		}
		this.open = next;
		if (emit) {
			this.openChangeEvent.emit({ open: next });
		}
		this.syncPopover();
	}

	private dismiss(reason: DismissReason, event: Event): void {
		this.setOpen(false);
		if (reason === 'escape') {
			event.preventDefault();
			this.getAnchorElement()?.focus();
		}
	}

	private usesExternalAnchor(): boolean {
		if (!this.anchor.trim()) {
			return false;
		}
		if (this.closest('rui-popover-trigger')) {
			return false;
		}
		return !this.querySelector('[data-popover-trigger]');
	}
}

export type RuiPopoverTriggerProps = {
	/** Whether the popover starts open. Default: `false`. */
	open?: boolean;
};

/**
 * `<rui-popover-trigger>` — coordinates open state between a trigger and child `rui-popover`.
 *
 * The custom element is a behavior host: it does not render the composed tree.
 * Import the script and place light-DOM children that match the contract below,
 * or use the `RuiPopoverTrigger` view helper which stamps the same targets.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-ref="root"]` — click delegate root. Toggles when the event target is inside `[data-popover-trigger]`.
 * - `[data-popover-trigger]` — pressable anchor (often wrapping a button).
 * - `rui-popover` — child custom element. Open state syncs both ways via `rui-open-change`.
 *
 * Nested hosts: `rui-popover` (see that element's contract for surface targets).
 *
 * @element rui-popover-trigger
 * @attr {boolean} open - Whether the popover starts open. Default: `false`.
 *
 * @remarks
 * Minimum tree: `[data-ref="root"]` > `[data-popover-trigger]` + `rui-popover`. BEM classes live on the view.
 */
@customElement('rui-popover-trigger')
export class RuiPopoverTrigger extends RadiantElement {
	declare readonly [JSX_PROPS]?: RuiPopoverTriggerProps;

	@prop({ type: Boolean, reflect: true, defaultValue: false }) open: boolean;

	@ref('root') rootTarget: HTMLElement | null;

	private getPopover(): RuiPopover | null {
		return this.querySelector('rui-popover');
	}

	protected override onConnected(): void {
		this.syncToPopover();
	}

	@bound
	@onUpdated(['open'])
	syncToPopover(): void {
		if (isServer) {
			return;
		}

		const popover = this.getPopover();
		if (!popover || typeof popover.setOpen !== 'function') {
			return;
		}
		if (popover.open !== this.open) {
			popover.setOpen(this.open, false);
		}
	}

	@onEvent({ ref: 'root', type: 'click' })
	onHostClick(event: Event): void {
		const target = event.target as HTMLElement | null;
		if (!target?.closest('[data-popover-trigger]')) {
			return;
		}
		this.open = !this.open;
		const popover = this.getPopover();
		if (popover && typeof popover.setOpen === 'function') {
			popover.setOpen(this.open);
		}
	}

	@onEvent({ selector: 'rui-popover', type: 'rui-open-change' })
	onPopoverOpenChange(event: CustomEvent<RuiPopoverOpenChangeDetail>): void {
		const popover = this.getPopover();
		if (event.target !== popover) {
			return;
		}
		this.open = event.detail.open;
	}
}

function resolvePopoverAnchor(trigger: HTMLElement): HTMLElement {
	const focusable = trigger.querySelector<HTMLElement>('button, a[href], input, select, textarea, [role="button"]');
	return focusable ?? trigger;
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-popover': RuiPopover;
		'rui-popover-trigger': RuiPopoverTrigger;
	}
}
