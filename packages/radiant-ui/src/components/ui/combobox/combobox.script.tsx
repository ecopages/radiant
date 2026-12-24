import type { JSX_PROPS } from '@ecopages/jsx';
import type { FormValue } from '@ecopages/radiant/form-associated-element';
import { customElement, onEvent, onUpdated, prop, ref, registerSsrPreparationCallback } from '@ecopages/radiant';
import { textContains } from '@/lib/text-filter';
import { needsUniqueId, uniqueId } from '@/lib/unique-id';
import type { RuiAutocomplete } from '../autocomplete/autocomplete.script';
import { findAssociatedLabel, syncFieldLabel } from '../shared/field-label';
import { SELECTION_TEXT_ATTRIBUTE, readFilterQuery } from '../shared/filter-query';
import { DeferredChipList } from '../shared/deferred-chip-list';
import { ListboxHost } from '../shared/listbox-host';
import { bindController } from '../../../controllers/controller';
import { getListboxOptionLabel, getListboxOptionValue } from '../shared/listbox-option';
import { createEventListenerController } from '../../../controllers/event-listener-controller';
import { createMutationController } from '../../../controllers/mutation-controller';
import { createListboxPopoverController } from '../shared/listbox-popover-controller';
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

export type RuiComboboxSelectionMode = 'single' | 'multiple';
export type RuiComboboxTriggerKind = 'input' | 'focus' | 'manual';

export type RuiComboboxProps = {
	value?: ViewMultiValue;
	/** Name used for native submission and field registration. */
	name?: string;
	/** Requires at least one selected value for form validation. */
	required?: boolean;
	/** Message of the validation error for an empty required selection. Default: `Select at least one option.` */
	requiredMessage?: string;
	/** Accessible name when there is no visible `RuiLabel` associated with the input. */
	label?: string;
	placeholder?: string;
	disabled?: boolean;
	selectionMode?: RuiComboboxSelectionMode;
	/** Whether selecting an option closes the popup; defaults to false for multiple. */
	shouldCloseOnSelect?: boolean;
	/**
	 * Controls what opens the listbox. `input` opens on typing (the default),
	 * `focus` also opens when the input receives focus, and `manual` requires the
	 * trigger button or an arrow key.
	 */
	triggerKind?: RuiComboboxTriggerKind;
	/** Render the popup in `document.body`, or in `portalContainer`, while it is open. Default: `false`. */
	portal?: boolean;
	/** CSS selector of the element a portaled popup goes to, resolved when the popup opens. */
	portalContainer?: string;
};

registerCatalogControl('rui-combobox', stringArrayValueAdapter);

/**
 * `<rui-combobox>` — a combobox with a filterable listbox popup.
 *
 * The custom element is a behavior host: it does not render the composed tree.
 * Import the script and place light-DOM children that match the contract below,
 * or use the `RuiCombobox*` view helpers which stamp the same targets.
 *
 * Implements the APG Combobox pattern (list autocomplete, manual selection).
 * DOM focus stays on the combobox input; visual focus moves into the popup via
 * `aria-activedescendant` when the user presses ArrowDown / ArrowUp.
 * Pair with `RuiLabel` (sibling, or via `RuiField`) for the visible name.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-ref="root"]` — shell for popover anchoring.
 * - `[data-combobox-input]` — text input. Host sets `id`, `role="combobox"`,
 *   `aria-haspopup="listbox"`, `aria-autocomplete="list"`, `aria-expanded`,
 *   `aria-controls`, `placeholder`, and `disabled`. Also stamps `data-autocomplete-input`.
 * - `[data-combobox-listbox]` — popup shell. Host toggles `hidden`.
 *
 * Per option (inside embedded listbox):
 * - `[role="option"]` — selection identity; see `rui-listbox`.
 *
 * Optional:
 * - `[data-combobox-trigger]` — popup toggle beside the input. Host sets
 *   `aria-expanded`, `aria-controls`, and `tabIndex="-1"`.
 * - `[data-combobox-clear]` — clears selection and input text. Host toggles
 *   `hidden` and `disabled`.
 * - `[data-combobox-value]` — chip region before the input in multiple mode.
 *
 * Do not set `role`, `aria-expanded`, `aria-controls`, or `aria-haspopup` on the
 * input — the host owns those.
 *
 * Parts the host reads, as plain markup without a host, so none of them joins the form:
 * - `[role="listbox"]` — options at `[role="option"]`, without a `rui-listbox` host; the host drives
 *   `aria-selected` and `aria-multiselectable` on it.
 * - `[data-tag-group]` inside `[data-combobox-value]` — multi-select chips the host paints and removes, and
 *   announces with a bubbling `rui-remove` event. The code that paints them loads the first time the host finds
 *   this element, so the chips are painted shortly after the host connects, not as it connects. Its `data-label`
 *   names the chip list, and its `data-remove-label` is a template for the remove button names, where `{label}` is
 *   the chip's label.
 *
 * Nested hosts: `rui-autocomplete` (optional) — filter wrapper inside `[data-combobox-listbox]`.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/combobox/
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-autocomplete-list/
 *
 * @element rui-combobox
 * @attr {string} value - Comma-separated selected values in markup; the property is `string[]`. Default: `[]`.
 * @attr {string} name - Name used for native submission and field registration. Default: `''`.
 * @attr {string} label - Accessible name when there is no visible `RuiLabel`. Default: `''`.
 * @attr {string} placeholder - Placeholder text for the input. Default: `''`.
 * @attr {boolean} required - Requires at least one selected value. Default: `false`.
 * @attr {string} required-message - Validation message for an empty required selection. Default: `Select at least one option.`
 * @attr {boolean} disabled - Disable the input and trigger. Default: `false`.
 * @attr {('single'|'multiple')} selection-mode - Single or multi-select. Default: `single`.
 * @attr {boolean} should-close-on-select - Whether selection closes the popup. Defaults to `true` for single and `false` for multiple.
 * @attr {('input'|'focus'|'manual')} trigger-kind - Controls what opens the listbox. Default: `input`.
 * @attr {boolean} portal - Render the popup in `document.body`, or in `portal-container`, while it is open. Default: `false`.
 * @attr {string} portal-container - CSS selector of the element a portaled popup goes to, resolved each time it opens. The `portalContainer` property also takes an element or a function that returns one.
 *
 * @remarks
 * Minimum tree: `[data-ref="root"]` > `[data-combobox-input]` + `[data-combobox-listbox]`
 * > `[role="listbox"]` > `[role="option"]`. BEM classes live on the view helpers.
 * With `portal` the popup leaves the host while it is open, so the host reads it from its popover controller, which finds it while it is portaled, and listens on it
 * directly instead of through the host.
 * Options added to the popup after the visitor typed, such as typeahead suggestions that arrive from a fetch, open the listbox when typing had left nothing to show.
 * Text typed before the script loads stays in the input, and the host filters and opens the listbox for it when the input has focus.
 *
 * In single mode the input shows the selected label, which does not filter: every option shows until the text is
 * edited. Until then it follows the selected option, also one that is relabelled or arrives after the value. Over it, the first Arrow Up or Arrow Down press moves to the selected option.
 * Named controls submit one entry per selected value. They follow disabled fieldsets and support native reset and restore.
 * Typed filter text is not a form value and is not listed in native `FormData`.
 */
@customElement('rui-combobox')
export class RuiCombobox extends MultiValueFormControl {
	declare readonly [JSX_PROPS]?: RuiComboboxProps;

	constructor() {
		super();
		stopInnerValueEvents(this, { except: '[data-combobox-input]' });
		registerSsrPreparationCallback(this, () => this.linkDescriptions());
	}

	@prop({ ...multiValuePropOptions, defaultValue: [] })
	value: string[];
	@prop({ type: String, defaultValue: '' }) label: string;
	@prop({ type: String, defaultValue: '' }) placeholder: string;
	@prop({ type: String, attribute: 'selection-mode', defaultValue: 'single' })
	selectionMode: RuiComboboxSelectionMode;
	@prop({ type: Boolean, attribute: 'should-close-on-select' }) shouldCloseOnSelect: boolean | undefined;
	@prop({ type: String, attribute: 'trigger-kind', reflect: true, defaultValue: 'input' })
	triggerKind: RuiComboboxTriggerKind;
	@prop({ type: Boolean, defaultValue: false }) portal: boolean;
	@prop(portalContainerPropOptions) portalContainer: RuiPortalContainer | null;

	private open = false;
	private initialized = false;
	/** The single-mode selection last applied to the input: its value, its label and the input element. */
	private shownSelection: { value: string; label: string; input: HTMLInputElement } | undefined;
	/**
	 * Set when typing left a query that no option matches and nothing is showing, so options that arrive next open
	 * the listbox. Any opening or closing clears it, so a list the visitor dismissed stays closed.
	 */
	private awaitingOptions = false;
	private readonly uid = uniqueId('rui-combobox');
	private readonly chips = bindController(
		this,
		new DeferredChipList({
			host: this,
			getContainer: () => this.querySelector<HTMLElement>('[data-combobox-value] [data-tag-group]'),
			isDisabled: () => this.effectiveDisabled,
			getFocusFallback: () => this.getInput(),
			onLoad: () => this.collection.syncChips(),
		}),
	);
	private readonly collection = new ListboxHost({
		getRoot: () => this,
		getSelectionMode: () => this.selectionMode,
		getValue: () => this.value,
		setValue: (value) => {
			this.value = value;
		},
		getPopup: () => this.getListboxPopup(),
		chips: this.chips,
	});
	private readonly listboxPopover = createListboxPopoverController(this, {
		getAnchor: () => this.rootTarget,
		getFloating: () => this.querySelector<HTMLElement>('[data-combobox-listbox]'),
		getOpen: () => this.open,
		getOptions: () => this.collection.getOptions(),
		getActiveDescendantHost: () => this.getInput(),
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
	 * @remarks It first attaches as the element connects, which can be before its children exist (markup added
	 * after the element is in the document), so each opening attaches it again to resolve the popup that exists now.
	 */
	private readonly popupListener = createEventListenerController(this, {
		getTarget: () => this.popupTarget,
		type: ['pointerover', 'mousedown', 'click'],
		listener: (event) => this.onPopupEvent(event),
	});

	/**
	 * Keeps the selection marks and the input's label in step with the options. Also wires options added to the popup
	 * and, while `awaitingOptions`, opens the listbox for them, so suggestions that load after the visitor typed open
	 * it.
	 *
	 * @remarks It attaches as the element connects and again each time `setOpen` runs, to find a popup that exists
	 * only now.
	 */
	private readonly optionsObserver = createMutationController(this, {
		getTarget: () => this.popupTarget,
		options: {
			childList: true,
			subtree: true,
			characterData: true,
			attributeFilter: ['id', 'data-label', 'data-value'],
		},
		onMutate: (records) => {
			this.collection.syncOptionSelection();
			this.syncFromValue();
			if (records.some((record) => Array.from(record.addedNodes).some(containsOption))) {
				this.ensureOptionIds();
				this.openForTypedText(this.awaitingOptions);
				return;
			}
			this.linkDescriptions();
		},
	});

	private get listboxId(): string {
		return `${this.uid}-list`;
	}

	private get inputId(): string {
		return `${this.uid}-input`;
	}

	private isMultiple(): boolean {
		return this.selectionMode === 'multiple';
	}

	private closesOnSelect(): boolean {
		return this.shouldCloseOnSelect ?? !this.isMultiple();
	}

	private getInput(): HTMLInputElement | null {
		return this.querySelector<HTMLInputElement>('[data-combobox-input]');
	}

	private getTrigger(): HTMLButtonElement | null {
		return this.querySelector<HTMLButtonElement>('[data-combobox-trigger]');
	}

	private getClear(): HTMLButtonElement | null {
		return this.querySelector<HTMLButtonElement>('[data-combobox-clear]');
	}

	private getListboxPopup(): HTMLElement | null {
		return this.popupTarget;
	}

	private ensureOptionIds(): void {
		this.listboxPopover.ensureOptionIds();
		this.linkDescriptions();
	}

	private linkDescriptions(): void {
		linkListboxOptionDescriptions(this.collection.getOptions());
	}

	private getAccessibleName(): string {
		const labelElement = findAssociatedLabel(this);
		return labelElement?.textContent?.trim() || this.label || 'Suggestions';
	}

	private isComboboxInput(target: EventTarget | null): target is HTMLInputElement {
		return (
			target instanceof HTMLElement && target.localName === 'input' && target.hasAttribute('data-combobox-input')
		);
	}

	private syncLabel(): void {
		const input = this.getInput();
		syncFieldLabel(this, input, {
			controlId: this.inputId,
			label: this.label,
			labelId: `${this.uid}-label`,
		});
	}

	private syncTrigger(): void {
		const trigger = this.getTrigger();
		const listbox = this.collection.getListbox();
		if (!trigger || !listbox) {
			return;
		}

		trigger.setAttribute('aria-expanded', String(this.open));
		trigger.setAttribute('aria-controls', listbox.id || this.listboxId);
		trigger.tabIndex = -1;

		trigger.disabled = this.effectiveDisabled;
	}

	private syncInput(): void {
		const input = this.getInput();
		const listbox = this.collection.getListbox();
		const popup = this.getListboxPopup();
		if (!input || !listbox) {
			return;
		}

		if (needsUniqueId(input)) {
			input.id = this.inputId;
		}

		if (needsUniqueId(listbox)) {
			listbox.id = this.listboxId;
		}

		input.setAttribute('role', 'combobox');
		input.setAttribute('aria-haspopup', 'listbox');
		input.setAttribute('aria-autocomplete', 'list');
		input.setAttribute('aria-expanded', String(this.open));
		input.setAttribute('aria-controls', listbox.id);
		listbox.setAttribute('aria-label', this.getAccessibleName());
		this.collection.syncMultiselectable(listbox);

		if (popup) {
			popup.removeAttribute('role');
			popup.removeAttribute('aria-label');
		}

		if (this.placeholder) {
			input.placeholder = this.isMultiple() && this.collection.getSelectedValues().length ? '' : this.placeholder;
		}

		input.disabled = this.effectiveDisabled;

		this.syncClear();
		this.syncTrigger();
	}

	private syncClear(): void {
		const clear = this.getClear();
		if (!clear) return;

		clear.disabled = this.effectiveDisabled;
		clear.hidden = this.collection.getSelectedValues().length === 0 && !(this.getInput()?.value ?? '');
	}

	private setVisualFocusCombobox(): void {
		this.listboxPopover.clearActiveOption();
		this.collection.syncOptionSelection();
	}

	private setOpen(next: boolean, options: { activate?: 'first' | 'last' | 'none' } = {}): void {
		if (next && this.effectiveDisabled) return;
		const activate = options.activate ?? 'none';
		this.awaitingOptions = false;
		this.open = next;
		const input = this.getInput();
		const popup = this.getListboxPopup();
		if (!input || !popup) {
			return;
		}

		input.setAttribute('aria-expanded', String(next));
		popup.toggleAttribute('hidden', !next);
		if (next) {
			this.popupListener.attach();
		}
		this.optionsObserver.attach();
		this.syncTrigger();

		if (!next) {
			this.listboxPopover.clearActiveOption();
			this.listboxPopover.syncPopoverPosition();
			return;
		}

		this.ensureOptionIds();
		this.listboxPopover.syncPopoverPosition();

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

	private getAutocomplete(): RuiAutocomplete | null {
		return this.popupTarget?.querySelector('rui-autocomplete') ?? null;
	}

	/**
	 * @remarks The `typeof` guard covers a nested `rui-autocomplete` that is not
	 * upgraded yet during the first prop update, when the element exists but its
	 * class methods are not attached. The inline filter below then stands in.
	 */
	private syncAutocompleteFilter(): void {
		const autocomplete = this.getAutocomplete();
		if (autocomplete && typeof autocomplete.syncFilter === 'function') {
			autocomplete.syncFilter();
			return;
		}

		const query = readFilterQuery(this.getInput());
		for (const option of this.collection.getOptions()) {
			const matches = textContains(getListboxOptionLabel(option), query, 'base');
			option.hidden = query.trim() !== '' && !matches;
		}
	}

	/** Restores the unfiltered collection when arrow navigation has no match to enter. */
	private showAllOptions(): void {
		for (const option of this.collection.getOptions()) {
			option.hidden = false;
		}
	}

	private syncFilter(): void {
		this.syncAutocompleteFilter();
	}

	private select(option: HTMLElement): void {
		if (this.effectiveDisabled || !this.collection.isSelectableOption(option)) {
			return;
		}

		this.collection.toggleValue(getListboxOptionValue(option));
		const input = this.getInput();
		this.syncFromValue(true);

		this.collection.syncChips();
		this.syncInput();
		this.collection.syncOptionSelection();
		this.commitSelection();
		if (this.closesOnSelect()) {
			this.setOpen(false);
		}
		this.syncFilter();
		if (this.open && this.listboxPopover.hasVisualFocus) {
			this.listboxPopover.setActiveOption(this.listboxPopover.getVisibleOptions().indexOf(option));
		}
		input?.focus();
	}

	/** Writes text the host chose: the selected label in single mode, which is not a filter query, or nothing. */
	private writeInput(input: HTMLInputElement, text: string): void {
		input.value = text;
		input.toggleAttribute(SELECTION_TEXT_ATTRIBUTE, !this.isMultiple() && text !== '');
	}

	/** The selected option's label, else the one last shown for `value`, as its option left the list, else `value`. */
	private selectionLabel(value: string): string {
		const option = this.collection.getOptions().find((item) => getListboxOptionValue(item) === value);
		const last = this.shownSelection?.value === value ? this.shownSelection.label : value;
		return (option && getListboxOptionLabel(option)) || last;
	}

	/**
	 * Applies the selection to the input: in single mode the selected label.
	 *
	 * @remarks It writes when the selection or the input element changed, and while the input still shows a label the
	 * host wrote, so text the visitor is typing is kept. `force`, for a pick, reset or restore, writes regardless.
	 * Until the host has initialized, only a selected value replaces text typed before its script loaded. In multiple
	 * mode the input holds the filter query, so only `force` clears it.
	 */
	private syncFromValue(force = false): void {
		const input = this.getInput();
		if (!input) {
			return;
		}

		if (this.isMultiple()) {
			this.shownSelection = undefined;
			input.removeAttribute(SELECTION_TEXT_ATTRIBUTE);
			if (force) {
				input.value = '';
			}
			return;
		}

		const value = this.collection.getSelectedValues()[0] ?? '';
		const previous = this.shownSelection;
		const label = this.selectionLabel(value);
		const unchanged = previous?.value === value && previous.input === input;
		this.shownSelection = { value, label, input };
		if (!this.initialized && !value) {
			return;
		}
		if (!force && unchanged && !input.hasAttribute(SELECTION_TEXT_ATTRIBUTE)) {
			return;
		}
		this.writeInput(input, label);
	}

	/** @remarks The chips move focus when the removed chip held it; the input takes it only when focus is nowhere. */
	private removeSelectedValue(value: string): void {
		if (this.effectiveDisabled || !this.collection.removeValue(value)) return;
		this.collection.syncChips();
		this.syncInput();
		this.collection.syncOptionSelection();
		this.commitSelection();
		if (!document.activeElement || document.activeElement === document.body) {
			this.getInput()?.focus();
		}
	}

	private clearSelection(): void {
		if (this.effectiveDisabled) return;
		const input = this.getInput();
		const hadValue = this.value.length > 0;
		const hadInput = Boolean(input?.value);
		this.collection.clearValues();
		if (input) this.writeInput(input, '');
		this.syncFilter();
		this.syncInput();
		this.collection.syncChips();
		this.collection.syncOptionSelection();
		if (hadValue) this.commitSelection();
		if (hadInput || hadValue) input?.focus();
	}

	private syncPortal(): void {
		this.listboxPopover.updateConfig({ portal: this.portal });
	}

	private initialize(): void {
		this.syncPortal();
		this.ensureOptionIds();
		this.syncLabel();
		this.syncInput();
		this.syncFromValue();
		this.collection.syncOptionSelection();
		this.collection.syncChips();
		this.setOpen(false);
		this.openForTypedText(true);
		const query = readFilterQuery(this.getInput());
		this.awaitingOptions = Boolean(query.trim()) && !this.open && this.triggerKind !== 'manual';
		this.initialized = true;
	}

	/**
	 * Applies the filter for the text in the input and, when `allowOpen`, opens the listbox for it, the way typing
	 * does, if the input has focus. It never closes the listbox.
	 */
	private openForTypedText(allowOpen: boolean): void {
		const input = this.getInput();
		if (!input || readFilterQuery(input).trim() === '') {
			return;
		}

		this.syncFilter();
		const hasVisibleOptions = this.listboxPopover.getVisibleOptions().length > 0;
		if (
			allowOpen &&
			hasVisibleOptions &&
			!this.open &&
			this.triggerKind !== 'manual' &&
			document.activeElement === input
		) {
			this.setOpen(true);
			this.setVisualFocusCombobox();
		}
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
		this.syncInput();
		this.syncFromValue();
		this.syncFilterWithoutQuery();
		this.collection.syncOptionSelection();
		this.collection.syncChips();
	}

	protected override restoreFormState(state: FormValue): void {
		super.restoreFormState(state);
		this.syncFromValue(true);
		this.syncFilter();
		this.setOpen(false);
	}

	/** @remarks Typed text keeps the filter it applied; only an empty input or a selected label shows every option. */
	private syncFilterWithoutQuery(): void {
		if (!readFilterQuery(this.getInput())) {
			this.syncFilter();
		}
	}

	/**
	 * @remarks With `trigger-kind="focus"`, only focus arriving from outside the host
	 * opens the listbox. Focus the host moves back itself (option select, clear,
	 * trigger, tag remove) comes from a descendant and never reopens it.
	 */
	@onEvent({ ref: 'root', type: 'focusin' })
	onRootFocusIn(event: FocusEvent): void {
		if (this.triggerKind !== 'focus' || !this.isComboboxInput(event.target)) {
			return;
		}

		if (
			event.relatedTarget instanceof Node &&
			(this.contains(event.relatedTarget) || this.popupTarget?.contains(event.relatedTarget))
		) {
			return;
		}

		this.syncFilter();
		this.setOpen(true);
		this.setVisualFocusCombobox();
	}

	/** @remarks Typing returns visual focus to the textbox. */
	@onEvent({ ref: 'root', type: 'input' })
	onRootInput(event: Event): void {
		if (this.effectiveDisabled || !this.isComboboxInput(event.target)) {
			return;
		}

		const input = event.target;
		input.removeAttribute(SELECTION_TEXT_ATTRIBUTE);
		this.syncFilter();
		const hasQuery = input.value.trim() !== '';
		const hasVisibleOptions = this.listboxPopover.getVisibleOptions().length > 0;
		if (hasQuery && hasVisibleOptions && (this.open || this.triggerKind !== 'manual')) {
			this.setOpen(true);
		} else if (!hasQuery && this.triggerKind === 'focus') {
			this.setOpen(true);
		} else if (!hasQuery || !hasVisibleOptions) {
			this.setOpen(false);
		}

		this.awaitingOptions = hasQuery && !hasVisibleOptions && this.triggerKind !== 'manual';
		this.setVisualFocusCombobox();
	}

	@onEvent({ ref: 'root', type: 'keydown', options: { capture: true } })
	onRootKeydown(event: KeyboardEvent): void {
		if (this.effectiveDisabled || !this.isComboboxInput(event.target)) {
			return;
		}

		this.handleInputKeydown(event);
	}

	private handleInputKeydown(event: KeyboardEvent): void {
		if (event.key === 'Home') {
			const input = this.getInput();
			if (!input) {
				return;
			}
			event.preventDefault();
			input.setSelectionRange(0, 0);
			this.setVisualFocusCombobox();
			return;
		}

		if (event.key === 'End') {
			const input = this.getInput();
			if (!input) {
				return;
			}
			event.preventDefault();
			const length = input.value.length;
			input.setSelectionRange(length, length);
			this.setVisualFocusCombobox();
			return;
		}

		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			this.syncFilter();
			if (!this.listboxPopover.getVisibleOptions().length) {
				this.showAllOptions();
			}
			if (this.moveToSelection(event)) {
				return;
			}
		}

		this.listboxPopover.handleKeydown(event, {
			isOpen: this.open,
			canUseSpace: false,
			tabSelectsActive: !this.isMultiple(),
			enterWhenClosed: 'ignore',
			enterWithoutActive: 'close',
			onOpen: (activation = 'none') => {
				this.syncFilter();
				this.setOpen(true, { activate: activation });
			},
			onClose: () => this.setOpen(false),
			onSelectActive: () => {
				const option = this.listboxPopover.getVisibleOptions()[this.listboxPopover.activeOptionIndex];
				if (option) {
					this.select(option);
				}
			},
			onEscapeWhenClosed: () => {
				const input = this.getInput();
				if (!input || !(input.value || (!this.isMultiple() && this.value.length > 0))) {
					return false;
				}
				const hadValue = this.value.length > 0;
				this.writeInput(input, '');
				this.value = [];
				if (hadValue) {
					this.commitSelection();
				}
				this.syncFilter();
				return true;
			},
		});
	}

	/**
	 * Takes the first arrow press over a selected label to the selected option, opening the listbox if needed, so
	 * that Tab or Enter from there keeps the selection. Returns whether it did.
	 */
	private moveToSelection(event: KeyboardEvent): boolean {
		if (event.altKey || event.ctrlKey || event.shiftKey || event.metaKey) return false;
		if (this.open && this.listboxPopover.hasVisualFocus) return false;
		if (!this.getInput()?.hasAttribute(SELECTION_TEXT_ATTRIBUTE)) return false;

		const selected = this.collection.getSelectedValues()[0];
		const index = this.listboxPopover
			.getVisibleOptions()
			.findIndex((option) => getListboxOptionValue(option) === selected);
		if (index < 0) return false;

		event.preventDefault();
		event.stopPropagation();
		if (!this.open) this.setOpen(true);
		this.listboxPopover.setActiveOption(index);
		return true;
	}

	@onEvent({ selector: '[data-combobox-trigger]', type: 'click' })
	onTriggerClick(event: Event): void {
		event.preventDefault();
		const input = this.getInput();
		if (!input || this.effectiveDisabled || input.disabled) {
			return;
		}

		if (this.open) {
			this.setOpen(false);
		} else {
			this.syncFilter();
			this.setOpen(true);
			this.setVisualFocusCombobox();
		}

		input.focus();
	}

	private onPopupEvent(event: Event): void {
		const option = this.collection.findOption(event.target);
		if (!option) {
			return;
		}
		if (event.type === 'mousedown') {
			event.preventDefault();
		} else if (event.type === 'click') {
			this.select(option);
		} else if (this.open && this.collection.isSelectableOption(option)) {
			const index = this.listboxPopover.getVisibleOptions().indexOf(option);
			if (index >= 0) {
				this.listboxPopover.setActiveOption(index);
			}
		}
	}

	@onEvent({ selector: '[data-combobox-value] [data-tag-group]', type: 'rui-remove' })
	onTagRemove(event: Event): void {
		const detail = (event as CustomEvent<{ value?: string }>).detail;
		if (detail?.value) this.removeSelectedValue(detail.value);
	}

	@onEvent({ selector: '[data-combobox-clear]', type: 'click' })
	onClearClick(event: Event): void {
		event.preventDefault();
		event.stopPropagation();
		this.clearSelection();
	}
}

function containsOption(node: Node): boolean {
	return (
		node instanceof HTMLElement &&
		(node.getAttribute('role') === 'option' || node.querySelector('[role="option"]') !== null)
	);
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-combobox': RuiCombobox;
	}
}
