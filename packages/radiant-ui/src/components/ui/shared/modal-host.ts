import { RadiantElement, bindTo, bound, event, onEvent, onUpdated, prop, ref } from '@ecopages/radiant';
import { isServer } from '@ecopages/radiant/is-server';
import type { EventEmitter } from '@ecopages/radiant/tools/event-emitter';
import { getFocusableElements } from '../../../controllers/focusable-elements';
import { ModalController } from '../../../controllers/modal-controller';
import { uniqueId } from '@/lib/unique-id';

const EXPANDED_TRIGGER = '[aria-expanded="true"]';
/** Every element built on `ModalHostElement`; add a new one here, since parts and events belong to the nearest host. */
export const MODAL_HOSTS = 'rui-dialog, rui-drawer';

/** Why a modal closed itself; a host adds its own reasons through `Extra`. */
export type ModalCloseDetail<Extra extends string = never> = {
	reason: 'escape' | 'backdrop' | 'dismiss' | Extra;
};

/**
 * What `rui-dialog` and `rui-drawer` share: the open state, the accessible name, the backdrop and the close controls.
 *
 * @remarks
 * The host reads `[data-ref="root"]`, `[data-ref="backdrop"]`, `[data-ref="dialog"]` and the `data-dialog-*` parts of
 * its own surface, never those of a modal nested in it. `ModalController` holds the page while it is open.
 */
export abstract class ModalHostElement<ExtraReason extends string = never> extends RadiantElement {
	constructor() {
		super();
		this.registerCleanupCallback(() => this.release());
	}

	@prop({ type: Boolean, reflect: true, defaultValue: false })
	@bindTo({ ref: 'root', bool: 'hidden', invert: true })
	open: boolean;

	@prop({ type: String, defaultValue: '' }) label: string;

	@prop({ type: Boolean, reflect: true, attribute: 'top-layer', defaultValue: false }) topLayer: boolean;

	@ref('root') rootTarget: HTMLElement | null;
	@ref('dialog') dialogTarget: HTMLElement | null;

	private get titleTarget(): HTMLElement | null {
		return this.ownElement('[data-dialog-title]');
	}

	private get descriptionTarget(): HTMLElement | null {
		return this.ownElement('[data-dialog-body]');
	}

	/**
	 * The first match that belongs to this modal, not to a modal nested inside it.
	 *
	 * @remarks
	 * A nested modal's title, body and close controls sit inside this host, so a plain query or a delegated
	 * listener would take them for its own and name, describe or close the outer modal from the inner one.
	 */
	protected ownElement(selector: string): HTMLElement | null {
		return Array.from(this.querySelectorAll<HTMLElement>(selector)).find((node) => this.owns(node)) ?? null;
	}

	private owns(node: EventTarget | null): boolean {
		return node instanceof Element && node.closest(MODAL_HOSTS) === this;
	}

	/**
	 * Whether `event` happened in this modal rather than one nested in it, read from the path it was dispatched on:
	 * a listener on the part, such as an app's `on:click`, may already have removed the part from the page.
	 */
	private ownsEvent(event: Event): boolean {
		return event.composedPath().find((node) => node instanceof Element && node.matches(MODAL_HOSTS)) === this;
	}

	@event({ name: 'rui-close', bubbles: true, composed: true })
	closeEvent: EventEmitter<ModalCloseDetail<ExtraReason>>;

	private lastOpen = false;
	private expandedAtPress: Element[] = [];
	private readonly modal = new ModalController({
		getSurface: () => this.dialogTarget,
		getRoot: () => this.rootTarget,
		getTopLayer: () => this.topLayer,
		getTopLayerElement: () => this,
		getFocusable: () => (this.dialogTarget ? this.getFocusable(this.dialogTarget) : []),
		getStrict: () => this.isFocusStrict(),
		onEscape: (event) => {
			event.preventDefault();
			this.dismiss('escape');
		},
	});
	private readonly uid = uniqueId('rui-modal');

	private get titleId(): string {
		return `${this.uid}-title`;
	}

	private get descriptionId(): string {
		return `${this.uid}-desc`;
	}

	protected override onConnected(): void {
		this.syncOpenState();
	}

	/**
	 * @remarks
	 * The modal state needs a document, so server rendering skips it.
	 * It starts and stops only when `open` actually changes; a `label` update while
	 * open must not restart the focus trap, which would remember an element inside the modal as the one to restore.
	 */
	@bound
	@onUpdated(['open', 'label'])
	syncOpenState(): void {
		if (!this.dialogTarget) {
			if (!this.open) {
				this.release();
			}
			return;
		}

		if (this.titleTarget?.textContent?.trim()) {
			this.titleTarget.id = this.titleId;
			this.dialogTarget.setAttribute('aria-labelledby', this.titleId);
			this.dialogTarget.removeAttribute('aria-label');
		} else if (this.label) {
			this.dialogTarget.setAttribute('aria-label', this.label);
			this.dialogTarget.removeAttribute('aria-labelledby');
		}

		if (this.descriptionTarget) {
			this.descriptionTarget.id = this.descriptionId;
			this.dialogTarget.setAttribute('aria-describedby', this.descriptionId);
		} else {
			this.dialogTarget.removeAttribute('aria-describedby');
		}

		if (isServer || this.open === this.lastOpen) {
			return;
		}
		this.lastOpen = this.open;

		if (this.open) {
			this.modal.attach();
		} else {
			this.release();
		}
	}

	/**
	 * @remarks
	 * Also runs when the element disconnects while open, so the page does not stay locked. `lastOpen` resets so a
	 * reconnected open modal traps and locks again.
	 */
	private release(): void {
		this.lastOpen = false;
		this.modal.destroy();
	}

	/** The Tab loop, in order. */
	protected getFocusable(surface: HTMLElement): HTMLElement[] {
		return getFocusableElements(surface);
	}

	/** Whether focus on the surface itself is pulled into the loop on Tab. */
	protected isFocusStrict(): boolean {
		return false;
	}

	protected dismiss(reason: ModalCloseDetail<ExtraReason>['reason']): void {
		if (!this.open) {
			return;
		}

		this.open = false;
		this.closeEvent.emit({ reason });
	}

	/**
	 * @remarks
	 * A popup inside the modal closes on the press, before the click on the backdrop arrives, and the same gesture
	 * must not then close the modal. The press records the expanded triggers inside the modal, and the click keeps
	 * the modal open only when one of them is no longer expanded or no longer connected, so a trigger that stays
	 * expanded (a command palette's combobox, a disclosure) never swallows the click. A press elsewhere, a
	 * cancelled press and a click without a press (assistive technology) leave nothing recorded.
	 */
	@onEvent({ ref: 'backdrop', type: 'pointerdown' })
	onBackdropPress(event: Event): void {
		this.expandedAtPress = this.ownsEvent(event)
			? Array.from(this.dialogTarget?.querySelectorAll(EXPANDED_TRIGGER) ?? [])
			: [];
	}

	@onEvent({ document: true, type: 'pointerdown' })
	onDocumentPress(event: Event): void {
		if (!this.ownsEvent(event) || (event.target as Element).closest('[data-ref="backdrop"]') === null) {
			this.expandedAtPress = [];
		}
	}

	@onEvent({ document: true, type: 'pointercancel' })
	onPressCancel(): void {
		this.expandedAtPress = [];
	}

	@onEvent({ ref: 'backdrop', type: 'click' })
	onBackdropClick(event: Event): void {
		if (!this.ownsEvent(event)) {
			return;
		}
		const closedAPopup = this.expandedAtPress.some(
			(trigger) => !trigger.isConnected || trigger.getAttribute('aria-expanded') !== 'true',
		);
		this.expandedAtPress = [];
		if (!closedAPopup) {
			this.dismiss('backdrop');
		}
	}

	@onEvent({ selector: '[data-dialog-close]', type: 'click' })
	onCloseClick(event: Event): void {
		if (this.ownsEvent(event)) {
			this.dismiss('dismiss');
		}
	}
}
