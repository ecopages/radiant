import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, bindTo, customElement, onEvent, onUpdated, prop } from '@ecopages/radiant';
import { uniqueId } from '@/lib/unique-id';
import { createRovingController } from '../../../controllers/roving-controller';
import { createSelectionController } from '../../../controllers/selection-controller';
import { syncFieldLabel } from '../shared/field-label';
import { getListboxOptionLabel, getListboxOptionValue } from '../shared/listbox-option';
import { multiValuePropOptions, type ViewMultiValue } from '@/lib/multi-value';
import { announceControlConnect } from '@/lib/form/control-protocol';
import { emitValueEvents } from '@/lib/form/value-events';

export type RuiListboxSelectionMode = 'single' | 'multiple';

export type RuiListboxProps = {
	value?: ViewMultiValue;
	/** Form field name. A `RuiField` registers the control with `RuiForm` under it. */
	name?: string;
	label?: string;
	disabled?: boolean;
	selectionMode?: RuiListboxSelectionMode;
	/**
	 * When true, the listbox is owned by a parent (e.g. `rui-select`). Selection and
	 * keyboard interaction are handled by the parent; border chrome is omitted so the
	 * parent popup can provide it.
	 */
	embedded?: boolean;
	/** When set, overrides the default border (`true` when standalone, `false` when embedded). */
	bordered?: boolean;
};

/**
 * `<rui-listbox>` — listbox selection behavior host.
 *
 * The custom element is a behavior host: it does not render the composed tree.
 * Import the script and place light-DOM children that match the contract below,
 * or use the `RuiListbox` view helpers which stamp the same targets.
 *
 * When `embedded` is set, a parent (select, combobox) owns selection and keyboard;
 * this host only syncs `aria-selected` and defers interaction.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[role="listbox"]` — option list surface. Host sets `id` (if missing), `aria-multiselectable` (multiple mode).
 *
 * Per option (inside the listbox):
 * - `[role="option"]` — selectable item. Host sets `aria-selected`, roving `tabIndex`.
 * - `data-value` — selection identity; fallback trimmed label text.
 * - `data-label` — accessible name when children include decorative nodes.
 *
 * Optional:
 * - `aria-disabled="true"` on an option — opt out of selection.
 *
 * Do not set `aria-selected` or `tabIndex` on options — the host owns those.
 * Author `hidden` or `aria-disabled="true"` to exclude options.
 *
 * Nested hosts: none.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/listbox/
 *
 * @element rui-listbox
 *
 * @attr {string} value - Comma-separated selected values in markup; the property is `string[]`. Default: `[]`.
 * @attr {string} name - Form field name, which a `RuiField` registers the control under. Default: `''`.
 * @attr {string} label - Accessible name for the list. Default: `''`.
 * @attr {boolean} disabled - Disable all selection. Default: `false`.
 * @attr {('single'|'multiple')} selection-mode - Single or multiple selection. Default: `single`.
 * @attr {boolean} embedded - Parent-owned listbox: selection handled by the parent. Default: `false`.
 * @attr {boolean} bordered - Override the border (`true` standalone, `false` embedded). Default: follows `embedded`.
 *
 *
 * @remarks
 * Minimum headless tree:
 *
 * ```html
 * <rui-listbox value="cat" label="Animal">
 *   <div role="listbox">
 *     <div role="option" data-value="cat">Cat</div>
 *     <div role="option" data-value="dog">Dog</div>
 *   </div>
 * </rui-listbox>
 * ```
 *
 * In multiple mode a click, Space or Enter toggles an option, Shift+click and Shift with an arrow, Home or End
 * select the range from the last option chosen or toggled, and Ctrl/Cmd+A selects every enabled option
 * (`SelectionController`). Single mode selects the option focus moves to and ignores those keys.
 *
 * BEM classes are presentation-only; see view `@cssclass`.
 * Not form-associated. An `embedded` listbox is the parent's option surface, not a field control.
 */
@customElement('rui-listbox')
export class RuiListbox extends RadiantElement {
	declare readonly [JSX_PROPS]?: RuiListboxProps;

	@prop({ ...multiValuePropOptions, defaultValue: [] })
	value: string[];
	@prop({ type: String, defaultValue: '' }) label: string;
	@prop({ type: Boolean, reflect: true, defaultValue: false }) disabled: boolean;

	@prop({ type: String, attribute: 'selection-mode', defaultValue: 'single' })
	@bindTo({
		selector: '[role="listbox"]',
		attr: 'aria-multiselectable',
		map: (mode) => (mode === 'multiple' ? 'true' : undefined),
	})
	selectionMode: RuiListboxSelectionMode;

	@prop({ type: Boolean, reflect: true, defaultValue: false }) embedded: boolean;
	@prop({ type: Boolean, reflect: true }) bordered: boolean | undefined;

	private readonly uid = uniqueId('rui-listbox');
	private readonly roving = createRovingController(this, {
		getItems: () => this.getOptions().filter((option) => !option.hidden),
		getTarget: (): HTMLElement => this,
		orientation: 'vertical',
		getEnabled: () => !this.embedded && !this.disabled,
		onMove: (option, event) => {
			if (this.selectionMode === 'multiple') this.selection.move(option, event);
			else this.selection.choose(option);
		},
		typeahead: { getLabel: getListboxOptionLabel },
	});
	private readonly selection = createSelectionController(this, {
		getItems: () => this.getOptions().filter((option) => !option.hidden),
		getValue: () => this.value,
		getMode: () => this.selectionMode,
		getValueOf: getListboxOptionValue,
		isSelectable: (option) => option.getAttribute('aria-disabled') !== 'true',
		getTarget: (): HTMLElement => this,
		getEnabled: () => !this.embedded && !this.disabled,
		onChange: (values) => {
			this.value = values;
			this.sync();
			emitValueEvents(this, { commit: true });
		},
	});

	protected override onConnected(): void {
		this.syncLabel();
		this.sync();
		announceControlConnect(this);
	}

	@onUpdated(['value', 'label', 'disabled', 'embedded', 'selectionMode'])
	onPropsUpdated(): void {
		this.syncLabel();
		this.sync();
	}

	private getOptions(): HTMLElement[] {
		return Array.from(this.querySelectorAll<HTMLElement>('[role="option"]'));
	}

	private syncLabel(): void {
		if (this.embedded) return;
		const list = this.querySelector<HTMLElement>('[role="listbox"]');
		if (!list) return;
		if (!list.id) list.id = `${this.uid}-list`;
		syncFieldLabel(this, list, {
			controlId: list.id,
			label: this.label,
			labelId: `${this.uid}-label`,
		});
	}

	/**
	 * Writes `aria-selected` and puts the tab stop on the focused option, else on the first selected one.
	 *
	 * @remarks Focus is read from the option's own root, so it also holds inside a shadow root; on the server no
	 * option has focus.
	 */
	private sync(): void {
		const options = this.getOptions();
		const selected = new Set(this.value);
		const active = this.roving.getActive();
		const root = active?.getRootNode();
		const focused = root && 'activeElement' in root && root.activeElement === active ? active : undefined;
		const tabStop = focused ?? options.find((option) => selected.has(getListboxOptionValue(option))) ?? options[0];
		for (const option of options) {
			const isSelected = selected.has(getListboxOptionValue(option));
			option.setAttribute('aria-selected', String(isSelected));
		}
		if (this.embedded) {
			for (const option of options) option.tabIndex = -1;
			return;
		}
		this.roving.sync(tabStop);
	}

	@onEvent({ selector: '[role="option"]', type: 'click' })
	onOptionClick(event: MouseEvent): void {
		if (this.embedded) {
			return;
		}

		const option = (event.target as HTMLElement).closest('[role="option"]') as HTMLElement | null;
		if (!option || !this.contains(option)) return;
		this.selection.click(option, event);
		option.focus();
	}

	@onEvent({ selector: '[role="option"]', type: 'keydown' })
	onOptionKeydown(event: KeyboardEvent): void {
		if (this.embedded) {
			return;
		}
		const current = (event.target as HTMLElement).closest('[role="option"]') as HTMLElement | null;
		if (!current) return;

		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			this.selection.activate(current);
		}
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-listbox': RuiListbox;
	}
}
