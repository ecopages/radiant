import type { JSX_PROPS } from '@ecopages/jsx';
import { bindTo, customElement, onEvent, onUpdated, prop } from '@ecopages/radiant';
import { uniqueId } from '@/lib/unique-id';
import { createRovingController } from '../../../controllers/roving-controller';
import { syncFieldLabel } from '../shared/field-label';
import { getListboxOptionValue } from '../shared/listbox-option';
import { multiValuePropOptions, type ViewMultiValue } from '@/lib/multi-value';
import { announceControlConnect } from '@/lib/form/control-protocol';
import { MultiValueFormControl } from '../shared/multi-value-form-control';

export type RuiListboxSelectionMode = 'single' | 'multiple';

export type RuiListboxProps = {
	value?: ViewMultiValue;
	/** Name used for native submission and field registration. */
	name?: string;
	/** Requires at least one selected value for form validation. */
	required?: boolean;
	/** Message of the validation error for an empty required selection. Default: `Select at least one option.` */
	requiredMessage?: string;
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
 * - `[role="listbox"]` — option list surface. Host sets `id` (if missing), `aria-multiselectable` (multiple mode) and `aria-disabled`.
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
 * @attr {string} name - Name used for native submission and field registration. Default: `''`.
 * @attr {string} label - Accessible name for the list. Default: `''`.
 * @attr {boolean} required - Requires at least one selected value. Default: `false`.
 * @attr {string} required-message - Validation message for an empty required selection. Default: `Select at least one option.`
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
 * BEM classes are presentation-only; see view `@cssclass`.
 * A named standalone listbox submits one entry per selected value and supports native reset and restore. An `embedded` listbox leaves selection and form lifecycle to its parent.
 */
@customElement('rui-listbox')
export class RuiListbox extends MultiValueFormControl {
	declare readonly [JSX_PROPS]?: RuiListboxProps;

	@prop({ ...multiValuePropOptions, defaultValue: [] })
	value: string[];
	@prop({ type: String, defaultValue: '' }) label: string;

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
		getItems: () => this.getOptions(),
		getTarget: (): HTMLElement => this,
		orientation: 'vertical',
		getEnabled: () => !this.embedded && !this.effectiveDisabled,
		onMove: (option) => {
			if (this.selectionMode !== 'multiple') this.select(option);
		},
	});

	protected override get participatesInForm(): boolean {
		return !this.embedded;
	}

	protected override validationAnchor(): HTMLElement {
		const options = this.getOptions();
		return options.find((option) => option.tabIndex === 0) ?? options[0] ?? super.validationAnchor();
	}

	protected override onConnected(): void {
		this.syncLabel();
		this.sync();
		announceControlConnect(this);
	}

	@onUpdated(['value', 'label', 'effectiveDisabled', 'embedded', 'selectionMode'])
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

	private getSelectedValues(): string[] {
		return this.value;
	}

	private setSelectedValues(values: string[]): void {
		this.value = values;
	}

	private sync(): void {
		const list = this.querySelector<HTMLElement>('[role="listbox"]');
		if (!this.embedded) {
			if (this.effectiveDisabled) {
				list?.setAttribute('aria-disabled', 'true');
			} else {
				list?.removeAttribute('aria-disabled');
			}
		}
		const options = this.getOptions();
		const selected = new Set(this.getSelectedValues());
		const tabStop = options.find((option) => selected.has(getListboxOptionValue(option))) ?? options[0];
		for (const option of options) {
			const isSelected = selected.has(getListboxOptionValue(option));
			option.setAttribute('aria-selected', String(isSelected));
		}
		if (this.embedded || this.effectiveDisabled) {
			for (const option of options) option.tabIndex = -1;
			return;
		}
		this.roving.sync(tabStop);
	}

	private select(option: HTMLElement): void {
		if (this.effectiveDisabled || option.getAttribute('aria-disabled') === 'true') return;
		const value = getListboxOptionValue(option);
		if (this.selectionMode === 'multiple') {
			const selected = new Set(this.getSelectedValues());
			if (selected.has(value)) selected.delete(value);
			else selected.add(value);
			this.setSelectedValues([...selected]);
		} else {
			this.setSelectedValues([value]);
		}
		this.sync();
		this.commitSelection();
		option.focus();
	}

	@onEvent({ selector: '[role="option"]', type: 'click' })
	onOptionClick(event: Event): void {
		if (this.embedded) {
			return;
		}

		const option = (event.target as HTMLElement).closest('[role="option"]') as HTMLElement | null;
		if (option && this.contains(option)) this.select(option);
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
			this.select(current);
			return;
		}
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-listbox': RuiListbox;
	}
}
