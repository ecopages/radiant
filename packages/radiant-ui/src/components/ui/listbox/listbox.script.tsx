import type { JSX_PROPS } from '@ecopages/jsx';
import { bindTo, customElement, onEvent, onUpdated, prop, registerSsrPreparationCallback } from '@ecopages/radiant';
import { needsUniqueId, uniqueId } from '@/lib/unique-id';
import { createMutationController } from '../../../controllers/mutation-controller';
import { createRovingController } from '../../../controllers/roving-controller';
import { createSelectionController } from '../../../controllers/selection-controller';
import { syncFieldLabel } from '../shared/field-label';
import { getListboxOptionLabel, getListboxOptionValue } from '../shared/listbox-option';
import { linkListboxOptionDescriptions } from '../shared/option-description';
import { multiValuePropOptions, type ViewMultiValue } from '@/lib/multi-value';
import { announceControlConnect, registerCatalogControl } from '@/lib/form/control-protocol';
import { stringArrayValueAdapter } from '@/lib/form/value-adapters';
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
	/** Draws a border around the list. Default: `true`. */
	bordered?: boolean;
};

registerCatalogControl('rui-listbox', stringArrayValueAdapter);

/**
 * `<rui-listbox>` — listbox selection behavior host.
 *
 * The custom element is a behavior host: it does not render the composed tree.
 * Import the script and place light-DOM children that match the contract below,
 * or use the `RuiListbox` view helpers which stamp the same targets.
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
 * - `[data-option-description]` — optional second line, with `aria-hidden="true"` so it stays out of the name.
 *   Host sets its `id` (if missing) and lists it in the option's `aria-describedby`.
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
 * @attr {boolean} bordered - Draws a border around the list. Default: `true`.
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
 * A named standalone listbox submits one entry per selected value and supports native reset and restore.
 * A listbox inside a select or combobox popup is not this host: the parent renders it without a host and owns its selection and form state.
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

	@prop({ type: Boolean, reflect: true }) bordered: boolean | undefined;

	private readonly uid = uniqueId('rui-listbox');
	private readonly roving = createRovingController(this, {
		getItems: () => this.getOptions().filter((option) => !option.hidden),
		getTarget: (): HTMLElement => this,
		orientation: 'vertical',
		getEnabled: () => !this.effectiveDisabled,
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
		getEnabled: () => !this.effectiveDisabled,
		onChange: (values) => {
			this.value = values;
			this.sync();
			this.commitSelection();
		},
	});

	constructor() {
		super();
		registerSsrPreparationCallback(this, () => this.linkDescriptions());
		createMutationController(this, {
			getTarget: () => this,
			options: { childList: true, subtree: true, attributeFilter: ['id'] },
			onMutate: () => this.linkDescriptions(),
		});
	}

	protected override validationAnchor(): HTMLElement {
		const options = this.getOptions();
		return (
			options.find((option) => option.tabIndex === 0) ??
			options.find(isAvailableOption) ??
			super.validationAnchor()
		);
	}

	protected override onConnected(): void {
		this.syncLabel();
		this.sync();
		this.linkDescriptions();
		announceControlConnect(this);
	}

	private linkDescriptions(): void {
		linkListboxOptionDescriptions(this.getOptions());
	}

	@onUpdated(['value', 'label', 'effectiveDisabled', 'selectionMode'])
	onPropsUpdated(): void {
		this.syncLabel();
		this.sync();
	}

	private getOptions(): HTMLElement[] {
		return Array.from(this.querySelectorAll<HTMLElement>('[role="option"]'));
	}

	private syncLabel(): void {
		const list = this.querySelector<HTMLElement>('[role="listbox"]');
		if (!list) return;
		if (needsUniqueId(list)) list.id = `${this.uid}-list`;
		syncFieldLabel(this, list, {
			controlId: list.id,
			label: this.label,
			labelId: `${this.uid}-label`,
		});
	}

	/**
	 * Writes `aria-selected` and puts the tab stop on the focused option, else on the first selected available
	 * option, else on the first available one.
	 *
	 * @remarks Focus is read from the option's own root, so it also holds inside a shadow root; on the server no
	 * option has focus.
	 */
	private sync(): void {
		const list = this.querySelector<HTMLElement>('[role="listbox"]');
		if (this.effectiveDisabled) {
			list?.setAttribute('aria-disabled', 'true');
		} else {
			list?.removeAttribute('aria-disabled');
		}
		const options = this.getOptions();
		const selected = new Set(this.value);
		const active = this.roving.getActive();
		const root = active?.getRootNode();
		const focused = root && 'activeElement' in root && root.activeElement === active ? active : undefined;
		const available = options.filter(isAvailableOption);
		const tabStop =
			focused ?? available.find((option) => selected.has(getListboxOptionValue(option))) ?? available[0];
		for (const option of options) {
			const isSelected = selected.has(getListboxOptionValue(option));
			option.setAttribute('aria-selected', String(isSelected));
		}
		if (this.effectiveDisabled || !tabStop) {
			for (const option of options) option.tabIndex = -1;
			return;
		}
		this.roving.sync(tabStop);
	}

	@onEvent({ selector: '[role="option"]', type: 'click' })
	onOptionClick(event: MouseEvent): void {
		if (this.effectiveDisabled) return;
		const option = (event.target as HTMLElement).closest('[role="option"]') as HTMLElement | null;
		if (!option || !this.contains(option)) return;
		this.selection.click(option, event);
		option.focus();
	}

	@onEvent({ selector: '[role="option"]', type: 'keydown' })
	onOptionKeydown(event: KeyboardEvent): void {
		const current = (event.target as HTMLElement).closest('[role="option"]') as HTMLElement | null;
		if (!current) return;

		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			this.selection.activate(current);
		}
	}
}

/** @remarks An option the author hid or marked `aria-disabled="true"` cannot take focus, so it is never a tab stop. */
function isAvailableOption(option: HTMLElement): boolean {
	return !option.hidden && option.getAttribute('aria-disabled') !== 'true';
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-listbox': RuiListbox;
	}
}
