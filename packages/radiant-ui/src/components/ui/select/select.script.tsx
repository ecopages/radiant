import type { JSX_PROPS } from '@ecopages/jsx';
import {
	bindTo,
	customElement,
	onEvent,
	onUpdated,
	prop,
	ref,
	registerSsrPreparationCallback,
} from '@ecopages/radiant';
import { uniqueId } from '@/lib/unique-id';
import { findAssociatedLabel, syncFieldLabel } from '../shared/field-label';
import type { ChipItem, ChipList } from '../shared/chip-list';
import { ListboxHost } from '../shared/listbox-host';
import { getListboxOptionLabel, getListboxOptionValue } from '../shared/listbox-option';
import { createEventListenerController } from '../../../controllers/event-listener-controller';
import { createListboxPopoverController } from '../shared/listbox-popover-controller';
import { createMutationController } from '../../../controllers/mutation-controller';
import { linkListboxOptionDescriptions } from '../shared/option-description';
import { multiValuePropOptions, type ViewMultiValue } from '@/lib/multi-value';
import {
	portalContainerPropOptions,
	resolvePortalContainer,
	type RuiPortalContainer,
} from '../shared/portal-container';
import { announceControlConnect, registerCatalogControl } from '@/lib/form/control-protocol';
import { stringArrayValueAdapter } from '@/lib/form/value-adapters';
import { stopInnerValueEvents } from '@/lib/form/value-events';
import { MultiValueFormControl } from '../shared/multi-value-form-control';

export type RuiSelectSelectionMode = 'single' | 'multiple';
export type RuiSelectTriggerKind = 'focus' | 'manual';

export type RuiSelectProps = {
	value?: ViewMultiValue;
	/** Name used for native submission and field registration. */
	name?: string;
	/** Requires at least one selected value for form validation. */
	required?: boolean;
	/** Message of the validation error for an empty required selection. Default: `Select at least one option.` */
	requiredMessage?: string;
	/** Accessible name when there is no visible `RuiLabel` associated with the trigger. */
	label?: string;
	placeholder?: string;
	disabled?: boolean;
	selectionMode?: RuiSelectSelectionMode;
	/**
	 * When `selectionMode` is `multiple`, whether selecting an option closes the popup.
	 * Defaults to false for multiple and true for single.
	 */
	shouldCloseOnSelect?: boolean;
	/**
	 * Controls what opens the listbox. `focus` opens when the trigger receives focus;
	 * `manual` requires a click, the toggle, or arrow keys (the default).
	 */
	triggerKind?: RuiSelectTriggerKind;
	/** Render the popup in `document.body`, or in `portalContainer`, while it is open. Default: `false`. */
	portal?: boolean;
	/** CSS selector of the element a portaled popup goes to, resolved when the popup opens. */
	portalContainer?: string;
};

registerCatalogControl('rui-select', stringArrayValueAdapter);

/**
 * `<rui-select>` — a select-only combobox with a button trigger and listbox popup.
 *
 * The custom element is a behavior host: it does not render the composed tree.
 * Import the script and place light-DOM children that match the contract below,
 * or use the `RuiSelect*` view helpers which stamp the same targets.
 *
 * Implements the APG Combobox pattern (select-only variant). DOM focus stays on the
 * trigger button; visual focus moves into the popup via `aria-activedescendant`.
 * Pair with `RuiLabel` (sibling, or via `RuiField`) for the visible name.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-ref="root"]` — shell for popover anchoring.
 * - `[data-select-trigger]` — combobox surface (a `div`, not a native button).
 *   Host sets `id`, `role="combobox"`, `aria-haspopup="listbox"`,
 *   `aria-autocomplete="none"`, `aria-expanded`, `aria-controls`, `tabIndex`,
 *   and `aria-disabled`. Do not use a `<button>` here: multi-select chips include
 *   remove buttons, and `<button>` in `<button>` aborts HTML parsing.
 * - `[data-select-value]` — selected value inside the trigger. Host sets
 *   `data-placeholder` when empty and may inject `[data-select-placeholder]`.
 * - `[data-select-listbox]` — popup shell. Host toggles `hidden`.
 *
 * Per option (inside embedded listbox):
 * - `[role="option"]` — selection identity; see `rui-listbox`.
 *
 * Optional:
 * - `[data-select-toggle]` — popup toggle beside the trigger. Host sets
 *   `aria-expanded` and `disabled`.
 * - `[data-select-clear]` — clears selection. Host toggles `hidden` and `disabled`.
 * - `[data-autocomplete-input]` — search field inside the listbox. When the popup
 *   is open the host moves `role="combobox"` and related `aria-*` to this input.
 *
 * Do not set `role`, `aria-expanded`, `aria-controls`, or `aria-haspopup` on
 * the trigger — the host owns those. The trigger must be a `div`, not a
 * `<button>`: multi-select chips render remove buttons inside it.
 *
 * Parts the host reads, as plain markup without a host, so none of them joins the form:
 * - `[role="listbox"]` — options at `[role="option"]`, without a `rui-listbox` host; the host drives
 *   `aria-selected` and `aria-multiselectable` on it.
 * - `[data-tag-group]` inside `[data-select-value]` — multi-select chips the host paints and removes, and
 *   announces with a bubbling `rui-remove` event. The code that paints them loads the first time the host finds
 *   this element, so the chips are painted shortly after the host connects, not as it connects.
 *
 * Nested hosts: `rui-autocomplete` (optional) — filter wrapper inside `[data-select-listbox]`.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/
 * @element rui-select
 * @attr {string} value - Comma-separated selected values in markup; the property is `string[]`. Default: `[]`.
 * @attr {string} name - Name used for native submission and field registration. Default: `''`.
 * @attr {string} label - Accessible name when there is no associated `RuiLabel`.
 * @attr {string} placeholder - Shown when nothing is selected.
 * @attr {boolean} required - Requires at least one selected value. Default: `false`.
 * @attr {string} required-message - Validation message for an empty required selection. Default: `Select at least one option.`
 * @attr {boolean} disabled - Disable the trigger and popup. Default: `false`.
 * @attr {('single'|'multiple')} selection-mode - Single or multi-select. Default: `single`.
 * @attr {boolean} should-close-on-select - Whether selecting closes the popup (defaults to `true` for single, `false` for multiple).
 * @attr {('focus'|'manual')} trigger-kind - Controls what opens the listbox. Default: `manual`.
 * @attr {boolean} portal - Render the popup in `document.body`, or in `portal-container`, while it is open. Default: `false`.
 * @attr {string} portal-container - CSS selector of the element a portaled popup goes to, resolved each time it opens. The `portalContainer` property also takes an element or a function that returns one.
 *
 * @remarks
 * Minimum tree: `[data-ref="root"]` > `[data-select-trigger]` > `[data-select-value]`,
 * sibling `[data-select-listbox]` > `[role="listbox"]` > `[role="option"]`.
 * BEM classes live on the view helpers; the host never queries them.
 * With `portal` the popup leaves the host while it is open, so the host reads it from its popover controller, which finds it while it is portaled, and listens on it
 * directly instead of through the host. Tab order follows the popup's place in the document, not the host.
 * Named controls submit one entry per selected value. They follow disabled fieldsets and support native reset and restore.
 */
@customElement('rui-select')
export class RuiSelect extends MultiValueFormControl {
	declare readonly [JSX_PROPS]?: RuiSelectProps;

	constructor() {
		super();
		stopInnerValueEvents(this, { except: '[data-autocomplete-input]' });
		registerSsrPreparationCallback(this, () => this.linkDescriptions());
		this.registerCleanupCallback(() => this.chips?.destroy());
	}

	@prop({ ...multiValuePropOptions, defaultValue: [] })
	@bindTo({ selector: '[data-select-clear]', bool: 'hidden', map: (value) => value.length === 0 })
	value: string[];
	@prop({ type: String, defaultValue: '' }) label: string;
	@prop({ type: String, defaultValue: '' }) placeholder: string;

	@prop({ type: String, attribute: 'selection-mode', defaultValue: 'single' }) selectionMode: RuiSelectSelectionMode;
	@prop({ type: Boolean, attribute: 'should-close-on-select' }) shouldCloseOnSelect: boolean | undefined;
	@prop({ type: String, attribute: 'trigger-kind', reflect: true, defaultValue: 'manual' })
	triggerKind: RuiSelectTriggerKind;
	@prop({ type: Boolean, defaultValue: false }) portal: boolean;
	@prop(portalContainerPropOptions) portalContainer: RuiPortalContainer | null;

	private open = false;
	private readonly uid = uniqueId('rui-select');
	/** Paints the chips of a multiple selection once their module has loaded. */
	private chips: ChipList | null = null;
	private chipsLoad: Promise<void> | null = null;
	private readonly collection = new ListboxHost({
		getRoot: () => this,
		getSelectionMode: () => this.selectionMode,
		getValue: () => this.value,
		setValue: (value) => {
			this.value = value;
		},
		getPopup: () => this.getListboxPopup(),
		chips: {
			getContainer: () => this.getChipContainer(),
			sync: (items) => this.paintChips(items),
		},
	});
	private readonly listboxPopover = createListboxPopoverController(this, {
		getAnchor: () => this.rootTarget,
		getFloating: () => this.querySelector<HTMLElement>('[data-select-listbox]'),
		getOpen: () => this.open,
		getOptions: () => this.collection.getOptions(),
		getActiveDescendantHost: () => this.getActiveDescendantHost(),
		getOptionIdPrefix: () => `${this.uid}-option`,
		getPortalContainer: () => resolvePortalContainer(this.portalContainer),
		onDismiss: () => this.setOpen(false),
	});

	@ref('root') rootTarget: HTMLElement | null;

	/** @remarks Read from the popover controller, which finds the popup while it is portaled out of the host. */
	private get popupTarget(): HTMLElement | null {
		return this.listboxPopover.getFloatingElement();
	}

	/**
	 * The popup is a separate listener target, not host delegation, because a portaled popup is outside the host
	 * and its events never bubble through it.
	 *
	 * @remarks They first attach as the element connects, which can be before its children exist (markup added
	 * after the element is in the document), so each opening attaches them again to resolve the popup that exists now.
	 */
	private readonly popupListeners = [
		createEventListenerController(this, {
			getTarget: () => this.popupTarget,
			type: ['pointerover', 'mousedown', 'click', 'input'],
			listener: (event) => this.onPopupEvent(event),
		}),
		createEventListenerController(this, {
			getTarget: () => this.popupTarget,
			type: 'keydown',
			options: { capture: true },
			listener: (event) => {
				if (event.target instanceof Element && event.target.matches('[data-autocomplete-input]')) {
					this.handleListboxKeydown(event);
				}
			},
		}),
	];

	/** Links the descriptions of options that arrive while the popup is open. */
	private readonly descriptionObserver = createMutationController(this, {
		getTarget: () => this.popupTarget,
		options: { childList: true, subtree: true },
		onMutate: () => this.linkDescriptions(),
	});

	private linkDescriptions(): void {
		linkListboxOptionDescriptions(this.collection.getOptions());
	}

	private attachPopupListeners(): void {
		for (const listener of this.popupListeners) {
			listener.attach();
		}
	}

	private get listboxId(): string {
		return `${this.uid}-list`;
	}

	private get triggerId(): string {
		return `${this.uid}-trigger`;
	}

	private isMultiple(): boolean {
		return this.selectionMode === 'multiple';
	}

	private closesOnSelect(): boolean {
		if (this.shouldCloseOnSelect != null) {
			return this.shouldCloseOnSelect;
		}
		return !this.isMultiple();
	}

	private getSearchInput(): HTMLInputElement | null {
		return this.popupTarget?.querySelector<HTMLInputElement>('[data-autocomplete-input]') ?? null;
	}

	private hasSearchInput(): boolean {
		return this.getSearchInput() != null;
	}

	/** Element that receives `aria-activedescendant` while the popup is open. */
	private getActiveDescendantHost(): HTMLElement | null {
		if (this.open && this.hasSearchInput()) {
			return this.getSearchInput();
		}

		return this.getTrigger();
	}

	private resetSearchFilter(): void {
		const search = this.getSearchInput();
		if (!search || search.value === '') {
			return;
		}

		search.value = '';
		search.dispatchEvent(new Event('input', { bubbles: true }));
	}

	private syncSearchInput(): void {
		const search = this.getSearchInput();
		const trigger = this.getTrigger();
		const listbox = this.collection.getListbox();
		if (!search || !listbox || !trigger) {
			return;
		}

		if (this.open) {
			search.setAttribute('role', 'combobox');
			search.setAttribute('aria-autocomplete', 'list');
			search.setAttribute('aria-expanded', 'true');
			search.setAttribute('aria-controls', this.listboxId);
			trigger.removeAttribute('aria-activedescendant');
			return;
		}

		search.removeAttribute('role');
		search.removeAttribute('aria-autocomplete');
		search.removeAttribute('aria-expanded');
		search.removeAttribute('aria-controls');
		search.removeAttribute('aria-activedescendant');
	}

	private focusPopupInput(): void {
		queueMicrotask(() => {
			this.getSearchInput()?.focus();
		});
	}

	private getChipContainer(): HTMLElement | null {
		return this.querySelector<HTMLElement>('[data-select-value] [data-tag-group]');
	}

	/**
	 * Paints the chips, loading their module the first time there is a chip group.
	 *
	 * @remarks A single select has no `[data-tag-group]`, so it neither loads nor runs that module. Until the module
	 * arrives the authored chips stay as they are; the select then paints the value it holds by then.
	 */
	private paintChips(items: ChipItem[]): void {
		if (this.chips) {
			this.chips.sync(items);
		} else if (this.getChipContainer()) {
			this.chipsLoad ??= this.loadChips();
		}
	}

	/** @remarks A select removed while loading is painted when it connects again. */
	private async loadChips(): Promise<void> {
		const { ChipList } = await import('../shared/chip-list');
		this.chips = new ChipList({
			getContainer: () => this.getChipContainer(),
			isDisabled: () => this.effectiveDisabled,
			getFocusFallback: () => this.getTrigger(),
		});
		if (this.isConnected) {
			this.syncTagGroup();
		}
	}

	private hasTagGroup(): boolean {
		return this.collection.hasChips();
	}

	private syncTagGroup(): void {
		const valueElement = this.getValueElement();
		this.collection.syncChips();
		if (!valueElement || !this.hasTagGroup()) {
			return;
		}
		this.syncTagGroupPlaceholder(valueElement, this.collection.getSelectedValues().length);
	}

	private syncTagGroupPlaceholder(valueElement: HTMLElement, selectedCount: number): void {
		let placeholder = valueElement.querySelector<HTMLElement>('[data-select-placeholder]');
		if (!this.placeholder) {
			placeholder?.remove();
			return;
		}

		if (!placeholder) {
			placeholder = document.createElement('span');
			placeholder.setAttribute('data-select-placeholder', 'true');
			valueElement.insertBefore(placeholder, valueElement.firstChild);
		}

		placeholder.textContent = this.placeholder;
		placeholder.hidden = selectedCount > 0;
		valueElement.toggleAttribute('data-placeholder', selectedCount === 0);
	}

	private removeSelectedValue(value: string): void {
		if (this.effectiveDisabled || !this.collection.removeValue(value)) {
			return;
		}
		this.syncValueDisplay();
		this.collection.syncOptionSelection();
		this.syncTagGroup();
		this.commitSelection();
	}

	private clearSelection(): void {
		if (this.effectiveDisabled || !this.collection.clearValues()) return;
		this.syncValueDisplay();
		this.collection.syncOptionSelection();
		this.syncTagGroup();
		this.commitSelection();
		this.getTrigger()?.focus();
	}

	private getTrigger(): HTMLElement | null {
		return this.querySelector<HTMLElement>('[data-select-trigger]');
	}

	private isTriggerFocusTarget(target: EventTarget | null): boolean {
		const trigger = this.getTrigger();
		if (!trigger || !(target instanceof Node)) {
			return false;
		}
		if (!trigger.contains(target)) {
			return false;
		}
		return !(target instanceof Element && target.closest('[data-tag-remove]'));
	}

	private getToggle(): HTMLButtonElement | null {
		return this.querySelector<HTMLButtonElement>('[data-select-toggle]');
	}

	private getValueElement(): HTMLElement | null {
		return this.querySelector<HTMLElement>('[data-select-value]');
	}

	private getListboxPopup(): HTMLElement | null {
		return this.popupTarget;
	}

	private ensureOptionIds(): void {
		this.listboxPopover.ensureOptionIds();
		this.linkDescriptions();
	}

	private getAccessibleName(): string {
		const labelElement = findAssociatedLabel(this);
		return labelElement?.textContent?.trim() || this.label || 'Options';
	}

	private syncLabel(): void {
		const trigger = this.getTrigger();
		syncFieldLabel(this, trigger, {
			controlId: this.triggerId,
			label: this.label,
			labelId: `${this.uid}-label`,
		});
	}

	private syncTrigger(): void {
		const disabled = this.effectiveDisabled;
		const trigger = this.getTrigger();
		if (trigger) {
			trigger.tabIndex = disabled ? -1 : 0;
			if (disabled) {
				trigger.setAttribute('aria-disabled', 'true');
			} else {
				trigger.removeAttribute('aria-disabled');
			}
		}
		const toggle = this.getToggle();
		if (toggle) toggle.disabled = disabled;
		const clear = this.querySelector<HTMLButtonElement>('[data-select-clear]');
		if (clear) clear.disabled = disabled;
		const listbox = this.collection.getListbox();
		const popup = this.getListboxPopup();
		if (!trigger || !listbox) {
			return;
		}

		if (!trigger.id) {
			trigger.id = this.triggerId;
		}

		if (!listbox.id) {
			listbox.id = this.listboxId;
		}

		trigger.setAttribute('role', 'combobox');
		trigger.setAttribute('aria-haspopup', 'listbox');
		trigger.setAttribute('aria-autocomplete', 'none');
		trigger.setAttribute('aria-expanded', String(this.open));
		trigger.setAttribute('aria-controls', this.listboxId);
		listbox.setAttribute('aria-label', this.getAccessibleName());
		this.collection.syncMultiselectable(listbox);

		if (popup) {
			popup.removeAttribute('role');
			popup.removeAttribute('aria-label');
			popup.removeAttribute('aria-multiselectable');
		}

		this.syncToggle();
		this.syncSearchInput();
	}

	private syncToggle(): void {
		const toggle = this.getToggle();
		if (!toggle) {
			return;
		}

		toggle.setAttribute('aria-expanded', String(this.open));
	}

	private syncValueDisplay(): void {
		if (this.hasTagGroup()) {
			this.syncTagGroup();
			return;
		}

		const valueElement = this.getValueElement();
		if (!valueElement || valueElement.childElementCount > 0) {
			return;
		}

		const selected = this.collection.getSelectedValues();
		if (selected.length === 0) {
			valueElement.textContent = '';
			valueElement.toggleAttribute('data-placeholder', true);
			if (this.placeholder) {
				valueElement.textContent = this.placeholder;
			}
			return;
		}

		valueElement.toggleAttribute('data-placeholder', false);
		if (this.isMultiple()) {
			valueElement.textContent = selected.map((value) => this.collection.labelForValue(value)).join(', ');
			return;
		}

		valueElement.textContent = this.collection.labelForValue(selected[0]);
	}

	private setOpen(next: boolean, options: { activate?: 'first' | 'last' | 'none' } = {}): void {
		if (next && this.effectiveDisabled) return;
		const activate = options.activate ?? 'none';
		this.open = next;
		const trigger = this.getTrigger();
		const popup = this.getListboxPopup();
		if (!trigger || !popup) {
			return;
		}

		trigger.setAttribute('aria-expanded', String(next));
		popup.toggleAttribute('hidden', !next);
		if (next) {
			this.attachPopupListeners();
			this.descriptionObserver.attach();
		}

		if (!next) {
			this.listboxPopover.clearActiveOption();
			this.resetSearchFilter();
			this.syncSearchInput();
			this.listboxPopover.syncPopoverPosition();
			return;
		}

		this.ensureOptionIds();
		this.syncSearchInput();
		this.listboxPopover.syncPopoverPosition();

		if (this.hasSearchInput()) {
			this.focusPopupInput();
		}

		if (activate === 'first') {
			const visible = this.listboxPopover.getVisibleOptions();
			this.listboxPopover.setActiveOption(visible.length ? 0 : -1);
			return;
		}

		if (activate === 'last') {
			const visible = this.listboxPopover.getVisibleOptions();
			this.listboxPopover.setActiveOption(visible.length ? visible.length - 1 : -1);
			return;
		}

		this.listboxPopover.clearActiveOption();
	}

	private selectOption(option: HTMLElement): void {
		if (this.effectiveDisabled || !this.collection.isSelectableOption(option)) {
			return;
		}

		this.collection.toggleValue(getListboxOptionValue(option));
		this.syncValueDisplay();
		this.collection.syncOptionSelection();
		this.commitSelection();

		if (this.closesOnSelect()) {
			this.resetSearchFilter();
			this.setOpen(false);
			this.getTrigger()?.focus();
		}
	}

	private handleListboxKeydown(event: KeyboardEvent): void {
		if (this.effectiveDisabled) return;
		this.listboxPopover.handleKeydown(event, {
			isOpen: this.open,
			canUseSpace: !this.hasSearchInput(),
			tabSelectsActive: !this.isMultiple(),
			enterWhenClosed: 'open',
			enterWithoutActive: 'ignore',
			getOptionLabel: this.disabled || this.hasSearchInput() ? undefined : getListboxOptionLabel,
			onOpen: (activation = 'none') => this.setOpen(true, { activate: activation }),
			onClose: (reason) => {
				this.setOpen(false);
				if (reason === 'arrow' || reason === 'escape') {
					this.getTrigger()?.focus();
				}
			},
			onSelectActive: () => {
				const option = this.listboxPopover.getVisibleOptions()[this.listboxPopover.activeOptionIndex];
				if (option) {
					this.selectOption(option);
				}
			},
		});
	}

	private handleTriggerKeydown(event: KeyboardEvent): void {
		this.handleListboxKeydown(event);
	}

	private syncPortal(): void {
		this.listboxPopover.updateConfig({ portal: this.portal });
	}

	private initialize(): void {
		this.syncPortal();
		this.ensureOptionIds();
		this.syncLabel();
		this.syncTrigger();
		this.syncValueDisplay();
		this.collection.syncOptionSelection();
		this.setOpen(false);
	}

	protected override onConnected(): void {
		this.initialize();
		announceControlConnect(this);
	}

	@onUpdated([
		'value',
		'label',
		'placeholder',
		'effectiveDisabled',
		'triggerKind',
		'selectionMode',
		'shouldCloseOnSelect',
		'portal',
	])
	onPropsUpdated(): void {
		if (this.effectiveDisabled && this.open) this.setOpen(false);
		this.syncPortal();
		this.syncLabel();
		this.syncTrigger();
		this.syncValueDisplay();
		this.collection.syncOptionSelection();
	}

	@onEvent({ selector: '[data-select-trigger], [data-select-toggle]', type: 'pointerdown' })
	onTriggerPointerDown(event: PointerEvent): void {
		if (this.triggerKind === 'focus') {
			event.preventDefault();
		}
	}

	/**
	 * @remarks A click on a chip's remove button reaches here until the code that paints the chips has loaded and
	 * handles it, and must not toggle the popup.
	 */
	@onEvent({ selector: '[data-select-trigger], [data-select-toggle]', type: 'click' })
	onTriggerClick(event: Event): void {
		event.preventDefault();
		if (event.target instanceof Element && event.target.closest('[data-tag-remove]')) {
			return;
		}
		const trigger = this.getTrigger();
		if (!trigger || this.effectiveDisabled) {
			return;
		}

		if (this.open) {
			this.setOpen(false);
		} else {
			this.setOpen(true);
		}

		if (this.open && this.hasSearchInput()) {
			this.focusPopupInput();
			return;
		}

		trigger.focus();
	}

	@onEvent({ selector: '[data-select-trigger]', type: 'keydown', options: { capture: true } })
	onTriggerKeydown(event: KeyboardEvent): void {
		this.handleTriggerKeydown(event);
	}

	@onEvent({ selector: '[data-select-value] [data-tag-group]', type: 'rui-remove' })
	onTagRemove(event: Event): void {
		const detail = (event as CustomEvent<{ value?: string }>).detail;
		if (!detail?.value) {
			return;
		}

		this.removeSelectedValue(detail.value);
	}

	@onEvent({ selector: '[data-select-clear]', type: 'click' })
	onClearClick(event: Event): void {
		event.preventDefault();
		event.stopPropagation();
		this.clearSelection();
	}

	@onEvent({ selector: '[data-select-value] [data-tag]', type: 'click' })
	onTagClick(event: Event): void {
		const target = event.target as HTMLElement;
		if (target.closest('[data-tag-remove]')) {
			return;
		}

		event.stopPropagation();
	}

	private onPopupEvent(event: Event): void {
		const target = event.target;
		if (!(target instanceof Element)) {
			return;
		}
		if (event.type === 'input') {
			if (this.open && target.matches('[data-autocomplete-input]')) {
				this.listboxPopover.clearActiveOption();
			}
			return;
		}
		const option = this.collection.findOption(target);
		if (!option) {
			return;
		}
		if (event.type === 'mousedown') {
			event.preventDefault();
		} else if (event.type === 'click') {
			this.selectOption(option);
		} else if (this.open && this.collection.isSelectableOption(option)) {
			const index = this.listboxPopover.getVisibleOptions().indexOf(option);
			if (index >= 0) {
				this.listboxPopover.setActiveOption(index);
			}
		}
	}

	/**
	 * @remarks With `trigger-kind="focus"`, only focus arriving from outside the host
	 * opens the listbox. Focus the host moves back itself (option select, clear,
	 * toggle, search input) comes from a descendant and never reopens it.
	 */
	@onEvent({ ref: 'root', type: 'focusin' })
	onRootFocusIn(event: FocusEvent): void {
		if (
			this.triggerKind !== 'focus' ||
			this.effectiveDisabled ||
			this.open ||
			!this.isTriggerFocusTarget(event.target)
		) {
			return;
		}

		if (
			event.relatedTarget instanceof Node &&
			(this.contains(event.relatedTarget) || this.popupTarget?.contains(event.relatedTarget))
		) {
			return;
		}

		this.setOpen(true);
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-select': RuiSelect;
	}
}
