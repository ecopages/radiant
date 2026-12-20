import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, customElement, onEvent, prop } from '@ecopages/radiant';
import { createRovingController } from '../../../controllers/roving-controller';
import { queryRovingTabindexItems } from '../../../controllers/focusable-elements';

export type RuiToolbarProps = {
	label?: string;
	/** When true, only one toggle button in the toolbar can stay pressed at a time. */
	exclusiveToggles?: boolean;
};

const TOGGLE_SELECTOR = 'button[data-toggle][aria-pressed]';

/**
 * `<rui-toolbar>` — horizontal control group with roving keyboard navigation.
 *
 * The custom element is a behavior host: it does not render toolbar chrome. Import
 * the script and place focusable controls as light-DOM descendants, or use
 * `RuiToolbar`, which stamps `[role="toolbar"]`.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - Focusable descendants — `button`, `a[href]`, `input`, `select`, `textarea`, or
 *   `[tabindex]`. Host sets roving `tabIndex` among non-`disabled` matches.
 *
 * Optional:
 * - `button[data-toggle][aria-pressed]` — toggle button. Host toggles `aria-pressed`
 *   on click, after the button's own listeners. With `exclusive-toggles`, only one
 *   pressed toggle stays active.
 *
 * Author `disabled` on controls to exclude them from roving focus. Author initial
 * `aria-pressed` on toggles; the host owns updates after click.
 *
 * Nested hosts: none.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/
 * @element rui-toolbar
 * @attr {string} label - Accessible name for the `role="toolbar"` region.
 * @attr {boolean} exclusive-toggles - Only one toggle button stays pressed at a time. Default: `false`.
 *
 * @remarks
 * The view stamps `[role="toolbar"]` with `data-ref="root"`. Arrow keys navigate
 * among focusable descendants anywhere under `<rui-toolbar>`.
 */
@customElement('rui-toolbar')
export class RuiToolbar extends RadiantElement {
	declare readonly [JSX_PROPS]?: RuiToolbarProps;

	@prop({ type: String, defaultValue: '' }) label: string;
	@prop({ type: Boolean, reflect: true, defaultValue: false }) exclusiveToggles: boolean;

	private readonly roving = createRovingController(this, {
		getItems: () => this.getItems(),
		getTarget: (): HTMLElement => this,
	});

	private getItems(): HTMLElement[] {
		return queryRovingTabindexItems(this);
	}

	protected override onConnected(): void {
		this.roving.sync();
	}

	private getToggleButtons(): HTMLButtonElement[] {
		return Array.from(this.querySelectorAll<HTMLButtonElement>(TOGGLE_SELECTOR)).filter(
			(button) => !button.disabled,
		);
	}

	/** The toggle each click landed on, and its state before any listener on the button ran. */
	private readonly presses = new WeakMap<Event, { button: HTMLButtonElement; wasPressed: boolean }>();

	@onEvent({ type: 'click', selector: TOGGLE_SELECTOR, options: { capture: true } })
	onToggleButtonPress(event: Event): void {
		const button = (event.target as HTMLElement).closest<HTMLButtonElement>(TOGGLE_SELECTOR);
		if (!button) {
			return;
		}

		if (button.disabled) {
			this.presses.delete(event);
		} else {
			this.presses.set(event, { button, wasPressed: button.getAttribute('aria-pressed') === 'true' });
		}
	}

	/**
	 * @remarks `RuiButton` flips `aria-pressed` in the same listener that calls the app's `onClick`, so the host lets
	 * the event through and writes the state from the one read before the click, which holds either way.
	 */
	@onEvent({ type: 'click', selector: TOGGLE_SELECTOR })
	onToggleButtonClick(event: Event): void {
		const press = this.presses.get(event);
		if (!press) {
			return;
		}

		if (this.exclusiveToggles) {
			for (const toggle of this.getToggleButtons()) {
				toggle.setAttribute('aria-pressed', 'false');
			}
		}

		press.button.setAttribute('aria-pressed', String(!press.wasPressed));
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-toolbar': RuiToolbar;
	}
}
