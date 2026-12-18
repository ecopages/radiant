import type { JSX_PROPS } from '@ecopages/jsx';
import { readFilterQuery } from '../shared/filter-query';
import { isResetBy } from '../shared/form-owner';
import { getListboxOptionLabel } from '../shared/listbox-option';
import { RadiantElement, customElement, onEvent, onUpdated, prop } from '@ecopages/radiant';
import { textContains, type TextFilterSensitivity } from '@/lib/text-filter';
import { createEventListenerController } from '../../../controllers/event-listener-controller';

export type RuiAutocompleteProps = {
	/** Filter sensitivity. Default: `base` (case-insensitive contains). */
	sensitivity?: TextFilterSensitivity;
	/** Controlled filter query. When unset, reads from the composed input. */
	inputValue?: string;
};

/**
 * `<rui-autocomplete>` — filters a composed collection from a text input.
 *
 * The custom element is a behavior host: it does not render filter markup.
 * Import the script and place light-DOM children that match the contract below,
 * or use `RuiAutocomplete` and its helpers, which stamp the same targets.
 *
 * ## Light-DOM contract
 *
 * Required (one of):
 * - `[data-autocomplete-input]` — search field inside this host. Host listens for `input`.
 * - External `[data-autocomplete-input]` on an ancestor `rui-combobox` or `rui-select`
 *   when this host does not contain the input.
 *
 * Collection (one of):
 * - `[data-autocomplete-collection]` — wrapper around filterable items.
 * - The host element itself — when no collection wrapper is provided.
 *
 * Per item inside the collection:
 * - `[role="option"]`, `[role="menuitem"]`, or `[data-tag]` — filterable rows. Host
 *   toggles `hidden` based on the query. Text match uses `data-label` or the item's
 *   label text.
 *
 * Optional:
 * - `[data-autocomplete-empty]` — no-results state. Host toggles `hidden` when matches exist.
 * - `[data-label]` on items — filter text; falls back to trimmed `textContent`, without a listbox option's selection
 *   indicator or description.
 *
 * Nested hosts: filterable items are often `rui-listbox` options or `rui-tag` chips;
 * this host only queries the role / data-tag selectors above, not listbox internals.
 *
 * @remarks When nested in `rui-combobox`, the combobox input acts as the filter
 * field. While it only shows the selected label (`data-rui-selection-text`), there is no query and every item
 * shows. `rui-select` uses a dedicated search input inside the popup instead.
 *
 * @see https://react-aria.adobe.com/Autocomplete
 *
 * @element rui-autocomplete
 *
 * @attr {string} sensitivity - Filter sensitivity: `base` (case-insensitive contains), `case`, or `accent`. Default: `base`.
 * @attr {string} input-value - Controlled filter query; when unset, reads from the composed input. Default: `''`.
 *
 * @remarks
 * `[data-ref="root"]` on the view is presentation only; the host does not query it.
 * BEM classes live on the view; the host never queries them.
 */
@customElement('rui-autocomplete')
export class RuiAutocomplete extends RadiantElement {
	declare readonly [JSX_PROPS]?: RuiAutocompleteProps;
	@prop({ type: String, defaultValue: 'base' }) sensitivity: TextFilterSensitivity;
	@prop({ type: String, attribute: 'input-value', defaultValue: '' }) inputValue: string;

	/** @remarks An input outside this element, owned by a combobox or select, can be replaced by a re-render, so the match is made on `document` at event time. */
	constructor() {
		super();
		createEventListenerController(this, {
			getTarget: () => document,
			type: 'input',
			listener: (event) => {
				const input = this.getInput();
				if (event.target === input && !this.contains(input)) {
					this.applyFilter();
				}
			},
		});
	}

	/**
	 * @remarks A combobox with `portal` moves its popup, and this element with it, out of the combobox, so `closest`
	 * finds no host. The input's `aria-controls` names the listbox inside this element, which is how the two stay
	 * linked wherever the popup sits.
	 */
	private getInput(): HTMLInputElement | null {
		const local = this.querySelector<HTMLInputElement>('[data-autocomplete-input]');
		if (local) {
			return local;
		}

		const host = this.closest('rui-combobox, rui-select');
		if (host) {
			return host.querySelector<HTMLInputElement>('[data-autocomplete-input]');
		}
		const listboxId = this.querySelector('[role="listbox"]')?.id;
		return listboxId
			? document.querySelector<HTMLInputElement>(
					`[data-autocomplete-input][aria-controls="${CSS.escape(listboxId)}"]`,
				)
			: null;
	}

	syncFilter(): void {
		this.applyFilter();
	}

	private getCollection(): HTMLElement | null {
		return this.querySelector<HTMLElement>('[data-autocomplete-collection]') ?? this;
	}

	private getFilterableItems(): HTMLElement[] {
		const collection = this.getCollection();
		if (!collection) {
			return [];
		}

		const options = Array.from(
			collection.querySelectorAll<HTMLElement>('[role="option"], [data-tag], [role="menuitem"]'),
		);
		return options.filter((item) => this.contains(item) || collection.contains(item));
	}

	private getQuery(): string {
		if (this.inputValue) {
			return this.inputValue;
		}

		return readFilterQuery(this.getInput());
	}

	private applyFilter(): void {
		const query = this.getQuery();
		const items = this.getFilterableItems();
		let visibleCount = 0;

		for (const item of items) {
			const matches = textContains(getListboxOptionLabel(item), query, this.sensitivity);
			item.hidden = !matches;
			if (matches) {
				visibleCount += 1;
			}
		}

		const emptyState = this.querySelector<HTMLElement>('[data-autocomplete-empty]');
		if (emptyState) {
			emptyState.toggleAttribute('hidden', visibleCount > 0);
		}
	}

	private initialize(): void {
		this.applyFilter();
	}

	protected override onConnected(): void {
		this.initialize();
	}

	@onUpdated(['sensitivity', 'inputValue'])
	onPropsUpdated(): void {
		this.applyFilter();
	}

	/**
	 * @remarks A native reset rewrites the input text without an `input` event. The
	 * reset event fires before the controls are restored, hence the timeout.
	 */
	@onEvent({ document: true, type: 'reset' })
	onFormReset(event: Event): void {
		if (event.target instanceof HTMLFormElement && isResetBy(event.target, this, this.getInput())) {
			setTimeout(() => this.applyFilter(), 0);
		}
	}

	@onEvent({ selector: '[data-autocomplete-input]', type: 'input' })
	onInput(): void {
		this.applyFilter();
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-autocomplete': RuiAutocomplete;
	}
}
