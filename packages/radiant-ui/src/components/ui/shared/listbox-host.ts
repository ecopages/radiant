import { needsUniqueId } from '@/lib/unique-id';
import type { RuiListboxSelectionMode } from '../listbox/listbox.script';
import type { ChipList } from './chip-list';
import { findAssociatedLabel } from './field-label';
import { getListboxOptionLabel, getListboxOptionValue } from './listbox-option';
import { linkListboxOptionDescriptions } from './option-description';

export type ListboxHostConfig = {
	getRoot: () => ParentNode | null;
	getSelectionMode: () => RuiListboxSelectionMode;
	getValue: () => string[];
	setValue: (value: string[]) => void;
	/**
	 * Popup shell that holds the `[role="listbox"]`.
	 *
	 * @remarks A portaled popup is no longer inside `getRoot()`, so the owner returns the element it holds.
	 */
	getPopup?: () => HTMLElement | null;
	/** The chips the owner paints for a multiple selection, when its view stamps a `[data-tag-group]`. */
	chips?: Pick<ChipList, 'getContainer' | 'sync'>;
	/** Updates the form and dispatches the owner's value events. Runs last in `applyChange()`. */
	commit?: () => void;
};

/**
 * Selection and listbox-host sync shared by select and combobox.
 *
 * @remarks Popup open state, filtering, and trigger-kind policy stay on the
 * owning custom element. This controller owns the contract both hosts must
 * agree on: the listbox without a host of its own and its name, the `string[]` value property, option
 * `aria-selected` and descriptions, optional chips, and the order in which a change is shown and committed. The comma-separated attribute
 * protocol is handled by `multiValueTransform` on each host.
 */
export class ListboxHost {
	private readonly config: ListboxHostConfig;

	constructor(config: ListboxHostConfig) {
		this.config = config;
	}

	getListbox(): HTMLElement | null {
		const popup = this.config.getPopup?.() ?? null;
		return (
			popup?.querySelector<HTMLElement>('[role="listbox"]') ??
			this.config.getRoot()?.querySelector<HTMLElement>('[role="listbox"]') ??
			popup
		);
	}

	getOptions(): HTMLElement[] {
		const listbox = this.getListbox();
		if (!listbox) {
			return [];
		}
		return Array.from(listbox.querySelectorAll<HTMLElement>('[role="option"]'));
	}

	getSelectedValues(): string[] {
		return this.config.getValue();
	}

	setSelectedValues(values: string[]): void {
		this.config.setValue(values);
	}

	toggleValue(optionValue: string): void {
		if (this.config.getSelectionMode() === 'multiple') {
			const selected = new Set(this.getSelectedValues());
			if (selected.has(optionValue)) {
				selected.delete(optionValue);
			} else {
				selected.add(optionValue);
			}
			this.setSelectedValues([...selected]);
			return;
		}
		this.setSelectedValues([optionValue]);
	}

	removeValue(optionValue: string): boolean {
		const selected = new Set(this.getSelectedValues());
		if (!selected.delete(optionValue)) {
			return false;
		}
		this.setSelectedValues([...selected]);
		return true;
	}

	clearValues(): boolean {
		if (this.getSelectedValues().length === 0) {
			return false;
		}
		this.setSelectedValues([]);
		return true;
	}

	/**
	 * Shows the values just set and then commits them, so a listener of the value events finds the whole control
	 * up to date.
	 *
	 * @param show - Writes the owner's own text for the values.
	 */
	applyChange(show: () => void): void {
		this.syncSelection();
		show();
		this.config.commit?.();
	}

	/** Paints the values as chips and as the options' `aria-selected`. */
	syncSelection(): void {
		this.syncChips();
		this.syncOptionSelection();
	}

	/** Whether `target` is in the owner or in its popup, which is outside the owner while it is portaled. */
	contains(target: EventTarget | null): boolean {
		return (
			target instanceof Node &&
			Boolean(this.config.getRoot()?.contains(target) || this.config.getPopup?.()?.contains(target))
		);
	}

	linkDescriptions(): void {
		linkListboxOptionDescriptions(this.getOptions());
	}

	/**
	 * Gives the listbox an id and a name, and wires `combobox`, the element that keeps focus, to it.
	 *
	 * @remarks The name is the text of the owner's visible label, else `label`. The popup shell around the listbox
	 * gives up a role and name of its own, so only the listbox is announced.
	 */
	syncCombobox(
		combobox: HTMLElement,
		listbox: HTMLElement,
		options: { owner: HTMLElement; listboxId: string; label: string; autocomplete: 'none' | 'list'; open: boolean },
	): void {
		if (needsUniqueId(listbox)) {
			listbox.id = options.listboxId;
		}
		combobox.setAttribute('role', 'combobox');
		combobox.setAttribute('aria-haspopup', 'listbox');
		combobox.setAttribute('aria-autocomplete', options.autocomplete);
		combobox.setAttribute('aria-expanded', String(options.open));
		combobox.setAttribute('aria-controls', listbox.id);
		listbox.setAttribute('aria-label', findAssociatedLabel(options.owner)?.textContent?.trim() || options.label);
		this.syncMultiselectable(listbox);

		const popup = this.config.getPopup?.();
		popup?.removeAttribute('role');
		popup?.removeAttribute('aria-label');
	}

	isSelectableOption(option: HTMLElement | null): option is HTMLElement {
		return option != null && option.getAttribute('aria-disabled') !== 'true' && !option.hidden;
	}

	syncOptionSelection(): void {
		const selected = new Set(this.getSelectedValues());
		for (const option of this.getOptions()) {
			option.setAttribute('aria-selected', String(selected.has(getListboxOptionValue(option))));
		}
	}

	syncMultiselectable(listbox: HTMLElement | null): void {
		if (!listbox) {
			return;
		}
		if (this.config.getSelectionMode() === 'multiple') {
			listbox.setAttribute('aria-multiselectable', 'true');
			return;
		}
		listbox.removeAttribute('aria-multiselectable');
	}

	hasChips(): boolean {
		return this.config.chips?.getContainer() != null;
	}

	syncChips(): void {
		const chips = this.config.chips;
		if (!chips) {
			return;
		}
		const options = this.getOptions();
		const items = this.getSelectedValues().flatMap((value) => {
			const option = options.find((item) => getListboxOptionValue(item) === value);
			return option ? [{ value, label: getListboxOptionLabel(option) }] : [];
		});
		chips.sync(items);
	}

	labelForValue(value: string): string {
		const match = this.getOptions().find((option) => getListboxOptionValue(option) === value);
		return match ? getListboxOptionLabel(match) : value;
	}
}
