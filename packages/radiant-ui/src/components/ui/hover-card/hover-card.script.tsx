import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, bound, customElement, event, onEvent, onUpdated, prop, ref } from '@ecopages/radiant';
import type { EventEmitter } from '@ecopages/radiant/tools/event-emitter';
import { findFirstFocusableCandidate } from '../../../controllers/focusable-elements';
import { uniqueId } from '@/lib/unique-id';
import { createHoverIntentController } from '../../../controllers/hover-intent-controller';
import { createPopoverController } from '../../../controllers/popover-controller';
import type { RuiPlacement } from '../../../controllers/placement';
import {
	portalContainerPropOptions,
	resolvePortalContainer,
	type RuiPortalContainer,
} from '../shared/portal-container';

export type RuiHoverCardOpenChangeDetail = {
	open: boolean;
};

export type RuiHoverCardProps = {
	/** Whether the card is open (controlled). */
	open?: boolean;
	/** Placement of the card relative to its anchor. Default: `bottom-start`. */
	placement?: RuiPlacement;
	/** Delay in ms before showing on hover/focus. Default: `600`. */
	delay?: number;
	/** Delay in ms before hiding after pointer/focus leaves. Default: `200`. */
	closeDelay?: number;
	/** Teleport the surface to `document.body`, or into the nearest modal surface that holds the anchor. Default: `true`. */
	portal?: boolean;
	/** CSS selector of the element a portaled surface goes to instead of `document.body`, resolved when it opens. */
	portalContainer?: string;
	/** Suppress hover/focus preview interactions. */
	disabled?: boolean;
	/** Accessible name for the preview dialog. Default: `Preview`. */
	contentLabel?: string;
};

/**
 * Default accessible name for the preview dialog.
 *
 * @remarks Must match the host `@prop` default: the SSR view seeds
 * `content-label` with it so the dialog is named before hydration.
 */
export const HOVER_CARD_DEFAULT_CONTENT_LABEL = 'Preview';

const HOVER_CARD_GAP = 8;
const LONG_PRESS_MS = 500;

/**
 * `<rui-hover-card>` — floating preview surfaced on hover or focus.
 *
 * The custom element is a behavior host: it does not render the composed tree.
 * Import the script and place light-DOM children that match the contract below,
 * or use the `RuiHoverCard` view helpers which stamp the same targets.
 *
 * Unlike `rui-tooltip`, the card can hold rich, interactive content (links,
 * avatars, buttons). It is not an APG tooltip: the panel does not use
 * `role="tooltip"` and may receive pointer and keyboard focus while open.
 *
 * Preview timing uses the warmup/cooldown model of `HoverIntentController`, shared by every hover card on the page: the first preview waits for `delay`, then subsequent
 * previews open immediately until the post-close cooldown elapses. `rui-tooltip` does not
 * take part; it always waits for its own `delay`. Touch pointers open on long press.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-hover-card-trigger]` — anchor wrapper. Host resolves the focusable anchor inside.
 * - `[data-ref="content"]` — floating preview surface. Host assigns `id` and `aria-label`
 *   (from `content-label`). The view seeds `role="dialog"`.
 * - `[data-ref="trigger"]` — focus bridge wrapping the anchor. Host listens for `focusin`,
 *   `focusout`, and `keydown` here.
 *
 * Host sets `aria-controls` and `aria-expanded` on the resolved anchor.
 * Do not set `id`, `aria-label`, `aria-controls`, or `aria-expanded` on the anchor or surface.
 *
 * Nested hosts: none.
 *
 * @element rui-hover-card
 * @attr {boolean} open - Whether the card is open (controlled). Default: `false`.
 * @attr {string} placement - Placement relative to the anchor. Default: `bottom-start`.
 * @attr {number} delay - Show delay in ms. Default: `600`.
 * @attr {number} close-delay - Hide delay in ms after pointer/focus leaves. Default: `200`.
 * @attr {boolean} portal - Teleport the surface to `document.body`, or into the nearest modal surface (`[aria-modal="true"]` or an open modal `<dialog>`) that holds the anchor. Default: `true`.
 * @attr {string} portal-container - CSS selector of the element a portaled surface goes to instead of `document.body`, resolved each time it opens. The `portalContainer` property also takes an element or a function that returns one.
 * @attr {boolean} disabled - Suppress hover/focus preview interactions. Default: `false`.
 * @attr {string} content-label - Accessible name for the preview dialog. Default: `Preview`.
 * @fires rui-open-change - Emitted when open state changes; `detail.open`.
 *
 * @cssprop --rui-hover-card-width - Panel width. Default: `20rem`. Override on `.rui-hover-card__content`.
 * @cssprop --rui-hover-card-padding - Panel padding. Default: `--space-inset`.
 * @cssprop --rui-hover-card-radius - Panel corner radius. Default: `--radius-container`.
 * @cssprop --rui-hover-card-surface - Panel fill. Default: `--background`.
 * @cssprop --rui-hover-card-border-color - Panel border. Default: `--border`.
 * @cssprop --rui-hover-card-shadow - Panel shadow. Default: `--shadow-overlay`.
 *
 * @remarks
 * `setOpen(next, emit?)` toggles open state. Minimum tree: `[data-ref="trigger"]` >
 * `[data-hover-card-trigger]` + `[data-ref="content"]`. BEM classes live on the view.
 */
@customElement('rui-hover-card')
export class RuiHoverCard extends RadiantElement {
	declare readonly [JSX_PROPS]?: RuiHoverCardProps;

	@prop({ type: Boolean, reflect: true, defaultValue: false }) open: boolean;
	@prop({ type: String, defaultValue: 'bottom-start' }) placement: RuiPlacement;
	@prop({ type: Number, defaultValue: 600 }) delay: number;
	@prop({ type: Number, defaultValue: 200 }) closeDelay: number;
	@prop({ type: Boolean, defaultValue: true }) portal: boolean;
	@prop(portalContainerPropOptions) portalContainer: RuiPortalContainer | null;
	@prop({ type: Boolean, reflect: true, defaultValue: false }) disabled: boolean;

	@prop({ type: String, attribute: 'content-label', reflect: true, defaultValue: HOVER_CARD_DEFAULT_CONTENT_LABEL })
	contentLabel: string;

	@ref('content') contentTarget: HTMLElement | null;

	@event({ name: 'rui-open-change', bubbles: true, composed: true })
	openChangeEvent: EventEmitter<RuiHoverCardOpenChangeDetail>;

	private readonly contentId = uniqueId('rui-hover-card');
	private readonly controller = createPopoverController(this, {
		getAnchor: () => this.getAnchor(),
		getFloating: () => this.contentTarget,
		getOpen: () => this.open,
		getPlacement: () => this.placement,
		getPortalContainer: () => resolvePortalContainer(this.portalContainer),
		onDismiss: (_reason, event) => this.dismissWithEscape(event),
		dismissOn: ['escape'],
	});
	private readonly hover = createHoverIntentController(this, {
		getTarget: () => this,
		getSurface: () => this.getFloatingElement(),
		getOpenTrigger: () => (this.open ? this : null),
		getEnabled: () => this.open || !this.disabled,
		getDelay: () => this.delay,
		getCloseDelay: () => this.closeDelay,
		sharesWarmup: true,
		onOpen: (_trigger, reason) => {
			this.openedByKeyboard = reason === 'focus';
			this.setOpen(true);
		},
		onClose: () => this.setOpen(false),
	});
	private longPressTimer: ReturnType<typeof setTimeout> | null = null;
	private openedByKeyboard = false;

	protected override onConnected(): void {
		this.syncCard();
	}

	override disconnectedCallback(): void {
		this.clearLongPress();
		super.disconnectedCallback();
	}

	private clearLongPress(): void {
		if (this.longPressTimer) clearTimeout(this.longPressTimer);
		this.longPressTimer = null;
	}

	private getAnchor(): HTMLElement | null {
		const trigger = this.querySelector<HTMLElement>('[data-hover-card-trigger]');
		if (trigger instanceof HTMLElement) {
			return findFirstFocusableCandidate(trigger) ?? trigger;
		}
		return findFirstFocusableCandidate(this) ?? this;
	}

	private getFloatingElement(): HTMLElement | null {
		return this.controller.getFloatingElement();
	}

	@bound
	@onUpdated(['open', 'placement', 'portal', 'disabled', 'contentLabel'])
	syncCard(): void {
		const anchor = this.getAnchor();
		const surface = this.getFloatingElement();

		if (surface) {
			surface.id = this.contentId;
			surface.setAttribute('aria-label', this.contentLabel);
		}
		if (anchor) {
			anchor.setAttribute('aria-controls', this.contentId);
			anchor.setAttribute('aria-expanded', String(this.open));
		}

		this.controller.updateConfig({
			gap: HOVER_CARD_GAP,
			portal: this.portal,
		});
		this.controller.sync();
		this.hover.attach();
	}

	setOpen(next: boolean, emit = true): void {
		if (this.disabled && next) {
			return;
		}
		if (this.open === next) {
			this.syncCard();
			return;
		}

		this.hover.cancel();
		this.open = next;

		if (emit) {
			this.openChangeEvent.emit({ open: next });
		}
		this.syncCard();
	}

	private isTouchPointer(event: PointerEvent): boolean {
		return event.pointerType === 'touch';
	}

	private dismissWithEscape(event: Event): void {
		event.preventDefault();
		const anchor = this.getAnchor();
		this.hover.dismiss();
		this.setOpen(false);
		if (anchor && document.activeElement !== anchor) {
			anchor.focus();
		}
	}

	@onEvent({ type: 'keydown', ref: 'trigger' })
	onHostKeydown(event: KeyboardEvent): void {
		if (!this.open || event.key !== 'Tab' || event.shiftKey || !this.openedByKeyboard) {
			return;
		}
		const floating = this.getFloatingElement();
		if (!floating) {
			return;
		}
		const first = findFirstFocusableCandidate(floating);
		if (!first) {
			return;
		}
		event.preventDefault();
		first.focus();
	}

	@onEvent({ host: true, type: 'pointerdown' })
	@bound
	onPointerDown(event: PointerEvent): void {
		if (this.disabled || !this.isTouchPointer(event)) {
			return;
		}
		this.clearLongPress();
		this.hover.cancel();
		this.longPressTimer = setTimeout(() => {
			this.openedByKeyboard = false;
			this.setOpen(true);
		}, LONG_PRESS_MS);
	}

	@onEvent({ host: true, type: 'pointerup' })
	@onEvent({ host: true, type: 'pointercancel' })
	@bound
	onPointerUp(): void {
		this.clearLongPress();
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-hover-card': RuiHoverCard;
	}
}
