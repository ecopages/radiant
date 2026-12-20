import type { JSX_PROPS } from '@ecopages/jsx';
import { createDismissController } from '../../../controllers/dismiss-controller';
import { FocusTrapController } from '../../../controllers/focus-trap-controller';
import { ScrollLockController } from '../../../controllers/scroll-lock-controller';
import { RadiantElement, bindTo, bound, customElement, event, onEvent, onUpdated, prop, ref } from '@ecopages/radiant';
import { isServer } from '@ecopages/radiant/is-server';
import type { EventEmitter } from '@ecopages/radiant/tools/event-emitter';
import { getFocusableElements } from '../../../controllers/focusable-elements';
import { uniqueId } from '@/lib/unique-id';

const EXPANDED_TRIGGER = '[aria-expanded="true"]';

export type RuiDialogProps = {
	/** Whether the dialog is open. Default: `false`. */
	open?: boolean;
	/**
	 * When `true`, uses `role="alertdialog"` for workflow-interrupting
	 * confirmations. Default: `false` (`role="dialog"`).
	 */
	alert?: boolean;
	/** Accessible name when there is no visible title. */
	label?: string;
};

export type RuiDialogCloseDetail = {
	reason: 'escape' | 'backdrop' | 'dismiss';
};

/**
 * `<rui-dialog>` — modal dialog behavior: focus trap, dismiss, and accessible naming.
 *
 * The custom element is a behavior host: it does not render the composed tree.
 * Import the script and place light-DOM children that match the contract below,
 * or use the `RuiDialog` view helpers which stamp the same targets.
 *
 * Implements the WAI-ARIA APG Dialog (Modal) pattern, and the Alert and Message
 * Dialogs pattern when `alert` is set.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-ref="root"]` — dialog chrome wrapper. Host toggles `hidden` when `open` is false.
 * - `[data-ref="backdrop"]` — scrim behind the surface. Click dismisses (`rui-close` reason `backdrop`).
 * - `[data-ref="dialog"]` — modal panel. Host sets `aria-labelledby` (from title),
 *   `aria-label` (from `label` when there is no title), and `aria-describedby` (from body).
 *   The view seeds `role="dialog"` or `role="alertdialog"`, `aria-modal="true"`, and `tabIndex="-1"`.
 *
 * Optional:
 * - `[data-dialog-title]` — visible name. Host assigns `id` and wires `aria-labelledby` when text is present.
 * - `[data-dialog-body]` — supplementary description. Host assigns `id` and wires `aria-describedby`.
 * - `[data-dialog-close]` — dismiss control. Click emits `rui-close` with reason `dismiss`.
 *
 * Provide either `[data-dialog-title]` with text or the `label` attribute for an accessible name.
 * Do not fight host-owned `aria-labelledby`, `aria-label`, `aria-describedby`, or `hidden` on `[data-ref="root"]`.
 *
 * Nested hosts: another `rui-dialog` may sit inside the surface; it names, describes and closes itself, and Escape and the backdrop act on the inner one first.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/
 *
 * @element rui-dialog
 * @attr {boolean} open - Whether the dialog is open. Default: `false`.
 * @attr {boolean} alert - Uses `role="alertdialog"` for workflow-interrupting confirmations. Default: `false`.
 * @attr {string} label - Accessible name when there is no visible title.
 * @fires rui-close - Emitted when the dialog is dismissed; `detail.reason` is `escape`, `backdrop`, or `dismiss`.
 *
 * @cssprop --rui-dialog-max-width - Surface max inline size. Default: `28rem`.
 * @cssprop --rui-dialog-padding - Surface padding. Default: `--space-inset`.
 * @cssprop --rui-dialog-radius - Surface corner radius. Default: `--radius-container`.
 * @cssprop --rui-dialog-surface - Surface fill. Default: `--background`.
 * @cssprop --rui-dialog-shadow - Surface shadow. Default: `--shadow-modal`.
 * @cssprop --rui-dialog-inset-x - Viewport inline inset below 600px. Default: `1rem`.
 *
 * @remarks
 * Minimum tree: `[data-ref="root"]` > backdrop + `[data-ref="dialog"]` with optional title, body, and close.
 * BEM classes live on the view `DialogShell` and helpers; the host never queries them.
 */
@customElement('rui-dialog')
export class RuiDialog extends RadiantElement {
	constructor() {
		super();
		createDismissController(this, {
			getSurface: () => this.dialogTarget,
			getOpen: () => this.open,
			onDismiss: (_reason, event) => {
				event.preventDefault();
				this.dismiss('escape');
			},
			triggers: ['escape'],
		});
		this.registerCleanupCallback(() => this.release());
	}

	declare readonly [JSX_PROPS]?: RuiDialogProps;

	@prop({ type: Boolean, reflect: true, defaultValue: false })
	@bindTo({ ref: 'root', bool: 'hidden', invert: true })
	open: boolean;

	@prop({ type: Boolean, reflect: true, defaultValue: false }) alert: boolean;
	@prop({ type: String, defaultValue: '' }) label: string;

	@ref('dialog') dialogTarget: HTMLElement | null;
	private get titleTarget(): HTMLElement | null {
		return this.ownElement('[data-dialog-title]');
	}

	private get descriptionTarget(): HTMLElement | null {
		return this.ownElement('[data-dialog-body]');
	}

	/**
	 * The first match that belongs to this dialog, not to a `rui-dialog` nested inside it.
	 *
	 * @remarks
	 * A nested dialog's title, body and close controls sit inside this host, so a plain query or a delegated
	 * listener would take them for its own and name, describe or close the outer dialog from the inner one.
	 */
	private ownElement(selector: string): HTMLElement | null {
		return Array.from(this.querySelectorAll<HTMLElement>(selector)).find((node) => this.owns(node)) ?? null;
	}

	private owns(node: EventTarget | null): boolean {
		return node instanceof Element && node.closest('rui-dialog') === this;
	}

	/**
	 * Whether `event` happened in this dialog rather than one nested in it, read from the path it was dispatched on:
	 * a listener on the part, such as an app's `on:click`, may already have removed the part from the page.
	 */
	private ownsEvent(event: Event): boolean {
		return event.composedPath().find((node) => node instanceof Element && node.localName === 'rui-dialog') === this;
	}

	@event({ name: 'rui-close', bubbles: true, composed: true })
	closeEvent: EventEmitter<RuiDialogCloseDetail>;

	private lastOpen = false;
	private expandedAtPress: Element[] = [];
	private readonly focusTrap = new FocusTrapController({
		getSurface: () => this.dialogTarget,
		getFocusable: () => this.getFocusable(),
		getStrict: () => this.alert,
	});
	private readonly scrollLock = new ScrollLockController();
	private readonly uid = uniqueId('rui-dialog');

	private get titleId(): string {
		return `${this.uid}-title`;
	}

	private get descriptionId(): string {
		return `${this.uid}-desc`;
	}

	protected override onConnected(): void {
		this.syncOpenState();
	}

	@onUpdated('alert')
	syncRole(): void {
		this.dialogTarget?.setAttribute('role', this.alert ? 'alertdialog' : 'dialog');
	}

	/**
	 * @remarks
	 * The focus trap and scroll lock need a document, so server rendering skips them.
	 * They start and stop only when `open` actually changes; a `label` update while
	 * open must not restart the trap, which would remember an element inside the dialog as the one to restore.
	 */
	@bound
	@onUpdated(['open', 'label'])
	syncOpenState(): void {
		if (!this.dialogTarget) {
			return;
		}

		this.syncRole();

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
			this.focusTrap.attach();
			this.scrollLock.attach();
		} else {
			this.release();
		}
	}

	/**
	 * @remarks
	 * Also runs when the element disconnects while open, so the page does not stay locked. `lastOpen` resets so a
	 * reconnected open dialog traps and locks again.
	 */
	private release(): void {
		this.lastOpen = false;
		this.focusTrap.destroy();
		this.scrollLock.destroy();
	}

	/**
	 * Focusable elements in the tab loop.
	 *
	 * @remarks
	 * With `alert`, the loop is limited to `[data-dialog-actions]` so the user must answer the
	 * prompt. An alert dialog with no focusable action falls back to the whole surface rather
	 * than trapping focus on nothing.
	 */
	private getFocusable(): HTMLElement[] {
		if (!this.dialogTarget) {
			return [];
		}
		if (this.alert) {
			const actions = Array.from(
				this.dialogTarget.querySelectorAll<HTMLElement>('[data-dialog-actions]'),
			).flatMap((row) => getFocusableElements(row));
			if (actions.length) {
				return actions;
			}
		}
		return getFocusableElements(this.dialogTarget);
	}

	private dismiss(reason: RuiDialogCloseDetail['reason']): void {
		if (!this.open) {
			return;
		}

		this.open = false;
		this.closeEvent.emit({ reason });
	}

	/**
	 * @remarks
	 * A popup inside the dialog closes on the press, before the click on the backdrop arrives, and the same gesture
	 * must not then close the dialog. The press records the expanded triggers inside the dialog, and the click keeps
	 * the dialog open only when one of them is no longer expanded or no longer connected, so a trigger that stays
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

declare global {
	interface HTMLElementTagNameMap {
		'rui-dialog': RuiDialog;
	}
}
