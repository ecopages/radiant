import type { JSX_PROPS } from '@ecopages/jsx';
import { customElement, onUpdated, prop } from '@ecopages/radiant';
import { getFocusableElements } from '../../../controllers/focusable-elements';
import { ModalHostElement, type ModalCloseDetail } from '../shared/modal-host';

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
	/**
	 * Shows the open dialog in the browser's top layer, so no ancestor confines or clips it. Read when it opens.
	 * Popups that other libraries add to `document.body` are then painted behind it. Default: `false`.
	 */
	topLayer?: boolean;
};

export type RuiDialogCloseDetail = ModalCloseDetail;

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
 * Host-owned on `<rui-dialog>`: `popover`, while `top-layer` or a modal below it puts the dialog in the top layer.
 *
 * Optional:
 * - `[data-dialog-title]` — visible name. Host assigns `id` and wires `aria-labelledby` when text is present.
 * - `[data-dialog-body]` — supplementary description. Host assigns `id` and wires `aria-describedby`.
 * - `[data-dialog-close]` — dismiss control. Click emits `rui-close` with reason `dismiss`.
 *
 * Provide either `[data-dialog-title]` with text or the `label` attribute for an accessible name.
 * Do not fight host-owned `aria-labelledby`, `aria-label`, `aria-describedby`, or `hidden` on `[data-ref="root"]`.
 *
 * While open, the page behind is inert and does not scroll. Elements marked `data-modal-keep` stay usable,
 * live regions keep announcing, and what is added to the page later stays usable until another modal opens.
 *
 * Nested hosts: another `rui-dialog` or a `rui-drawer` may sit inside the surface; it names, describes and closes itself, and Escape and the backdrop act on the inner one first.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/
 *
 * @element rui-dialog
 * @attr {boolean} open - Whether the dialog is open. Default: `false`.
 * @attr {boolean} alert - Uses `role="alertdialog"` for workflow-interrupting confirmations. Default: `false`.
 * @attr {string} label - Accessible name when there is no visible title.
 * @attr {boolean} top-layer - Shows the open dialog in the browser's top layer; read when it opens. Default: `false`.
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
export class RuiDialog extends ModalHostElement {
	declare readonly [JSX_PROPS]?: RuiDialogProps;

	@prop({ type: Boolean, reflect: true, defaultValue: false }) alert: boolean;

	protected override onConnected(): void {
		super.onConnected();
		this.syncRole();
	}

	@onUpdated('alert')
	syncRole(): void {
		this.dialogTarget?.setAttribute('role', this.alert ? 'alertdialog' : 'dialog');
	}

	/**
	 * @remarks
	 * With `alert`, the loop is limited to `[data-dialog-actions]` so the user must answer the
	 * prompt. An alert dialog with no focusable action falls back to the whole surface rather
	 * than trapping focus on nothing.
	 */
	protected override getFocusable(surface: HTMLElement): HTMLElement[] {
		if (this.alert) {
			const actions = Array.from(surface.querySelectorAll<HTMLElement>('[data-dialog-actions]')).flatMap((row) =>
				getFocusableElements(row),
			);
			if (actions.length) {
				return actions;
			}
		}
		return super.getFocusable(surface);
	}

	protected override isFocusStrict(): boolean {
		return this.alert;
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-dialog': RuiDialog;
	}
}
