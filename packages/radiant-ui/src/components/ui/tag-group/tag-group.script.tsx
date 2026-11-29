import type { JSX_PROPS } from '@ecopages/jsx';
import { customElement, event, onEvent, onUpdated, prop, state } from '@ecopages/radiant';
import type { EventEmitter } from '@ecopages/radiant/tools/event-emitter';
import { createRuiIconX } from '@/lib/icons/x';
import { uniqueId } from '@/lib/unique-id';
import { createRovingController } from '../../../controllers/roving-controller';
import { createSortableController, type SortableChange } from '../../../controllers/sortable-controller';
import { multiValuePropOptions, type ViewMultiValue } from '@/lib/multi-value';
import { announceControlConnect } from '@/lib/form/control-protocol';
import { MultiValueFormControl } from '../shared/multi-value-form-control';

export type RuiTagGroupSelectionMode = 'single' | 'multiple';
export type RuiTagGroupItem = { value: string; label: string };

export type RuiTagGroupProps = {
	value?: ViewMultiValue;
	/** Name used for native submission and field registration. */
	name?: string;
	/** Requires at least one selected value for form validation. */
	required?: boolean;
	/** Message of the validation error for an empty required selection. Default: `Select at least one option.` */
	requiredMessage?: string;
	label?: string;
	disabled?: boolean;
	selectionMode?: RuiTagGroupSelectionMode;
	/** Disables selection when the parent component owns the selected values. */
	embedded?: boolean;
	/** Lets tags be reordered by pointer drag, or by keyboard: Space lifts, arrows move, Space or Enter drops, Escape cancels. */
	reorderable?: boolean;
};

export type RuiTagGroupRemoveDetail = { value: string };
/** `from` and `to` are indexes among the tags that take part in keyboard movement (not `hidden`, not `aria-disabled`). */
export type RuiTagGroupReorderDetail = { value: string; from: number; to: number };

/**
 * `<rui-tag-group>` — a focusable list of tags with optional selection and removal.
 *
 * The custom element is a behavior host: it does not render tag markup. Import the
 * script and place any light-DOM children that match the contract below, or use
 * `RuiTagGroup` / `RuiTagList` / `RuiTag`, which stamp the same targets.
 *
 * Use inside `RuiSelectValue` for multi-select chips. Set `embedded` so this host
 * does not toggle selection; the parent owns `value`.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-tag-list]` — list container. Host sets `id`, `role="list"`, `aria-label`
 *   (from `label`, fallback `Tags`), and `aria-disabled` when `disabled`.
 * - `[data-tag]` — one item, descendant of the list. Host sets `id` when missing,
 *   `role="listitem"`, `aria-selected`, and roving `tabIndex`.
 *
 * Per tag:
 * - `[data-value]` — selection and remove identity. Falls back to trimmed text.
 * - `[data-label]` — used in the remove control's accessible name. Falls back to trimmed text.
 *
 * Optional:
 * - `[data-tag-remove]` — control inside a tag. Host sets `type="button"`,
 *   `tabIndex="-1"`, and `aria-label="Remove {label}"`. Omit for a non-removable tag.
 * - `[data-ref="root"]` — wrapper required only when calling `setItems()`.
 *
 * Author `hidden` or `aria-disabled="true"` on a tag to exclude it from keyboard
 * movement; `aria-disabled` also blocks selection and removal (the remove control is
 * disabled, and Delete / Backspace do nothing). Do not set `role`,
 * `aria-selected`, or `tabIndex` on tags — the host owns those.
 *
 * Nested hosts: none. Parent hosts (`rui-select`) query `rui-tag-group` by tag name.
 *
 * @see https://react-aria.adobe.com/TagGroup
 * @element rui-tag-group
 * @attr {string} value - Comma-separated selected values in markup; the property is `string[]`. Default: `[]`.
 * @attr {string} name - Name used for native submission and field registration. Default: `''`.
 * @attr {string} label - Accessible name for the tag list.
 * @attr {boolean} required - Requires at least one selected value. Default: `false`.
 * @attr {string} required-message - Validation message for an empty required selection. Default: `Select at least one option.`
 * @attr {boolean} disabled - Disable selection and removal. Default: `false`.
 * @attr {('single'|'multiple')} selection-mode - Allow one or many selected tags. Default: `multiple`.
 * @attr {boolean} embedded - Disables selection when the parent component owns the selected values. Default: `false`.
 * @attr {boolean} reorderable - Lets tags be reordered. Default: `false`.
 * @fires rui-remove - Emitted when a tag is removed; `detail.value` is the removed tag's value.
 * @fires rui-reorder - Emitted after a reorder is applied; `detail` is `{ value, from, to }`: the moved tag's value and its
 * old and new index among the tags that take part in keyboard movement.
 *
 * @remarks
 * Minimum tree: `[data-tag-list]` > `[data-tag][data-value][data-label]` with optional
 * `[data-tag-remove]` inside. `setItems()` switches to a Derived Tree: it hides the
 * authored list and paints chips into `[data-rui-managed-list]` (do not author that
 * marker). `resync()` re-reads authored children after in-place mutations.
 * BEM classes live on the view helpers; the host never queries them.
 * A named standalone tag group submits one entry per selected value and supports native reset and restore. An `embedded` tag group leaves form state to its parent.
 *
 * With `reorderable`, tags reorder through `SortableController`. Press and drag a tag, or focus it and press Space
 * to lift it, arrows to move, Space or Enter to drop and Escape to cancel; the host moves the node (or reorders the
 * `setItems()` list), focuses it, and emits `rui-reorder`. Space lifts instead of selecting, so selection stays on
 * click and Enter. `value` is the selection and does not change with the order: read the order from the DOM or from
 * `rui-reorder`. Steps are announced through a visually hidden `[data-tag-announcer]` live region the host appends
 * to itself on the first announcement. While a tag is lifted the arrows belong to the sort, not to roving focus.
 */
@customElement('rui-tag-group')
export class RuiTagGroup extends MultiValueFormControl {
	declare readonly [JSX_PROPS]?: RuiTagGroupProps;

	@prop({ ...multiValuePropOptions, defaultValue: [] })
	value: string[];
	@prop({ type: String, defaultValue: '' }) label: string;
	@prop({ type: String, attribute: 'selection-mode', defaultValue: 'multiple' })
	selectionMode: RuiTagGroupSelectionMode;
	@prop({ type: Boolean, reflect: true, defaultValue: false }) embedded: boolean;

	@prop({ type: Boolean, reflect: true, defaultValue: false }) reorderable: boolean;

	@event({ name: 'rui-remove', bubbles: true, composed: true })
	removeEvent: EventEmitter<RuiTagGroupRemoveDetail>;

	@event({ name: 'rui-reorder', bubbles: true, composed: true })
	reorderEvent: EventEmitter<RuiTagGroupReorderDetail>;

	private readonly uid = uniqueId('rui-tag-group');
	/**
	 * CE-owned chip list. `null` means the view still owns Authored Children;
	 * an array (including empty) means `setItems` has taken over as a Derived Tree.
	 */
	@state private derivedItems: RuiTagGroupItem[] | null = null;

	/**
	 * The value of a reordered tag to focus once the derived list has re-rendered.
	 *
	 * @remarks The managed list replaces its chips on every `derivedItems` change, so the moved node is new.
	 */
	private focusAfterRender: string | null = null;

	private readonly roving = createRovingController(this, {
		getItems: () => this.getVisibleTags(),
		getTarget: (): HTMLElement => this,
		getEnabled: () => !this.effectiveDisabled && this.sortable.getState() === null,
	});
	private readonly sortable = createSortableController(this, {
		getContainer: () => this,
		getItems: () => this.getVisibleTags(),
		axis: 'both',
		liftKeys: [' '],
		getEnabled: () => this.reorderable && !this.effectiveDisabled,
		getLabel: (tag) => this.getTagLabel(tag),
		announce: (message) => this.announce(message),
		onChange: (change) => this.reorderTag(change),
	});

	/**
	 * The polite live region for reorder messages.
	 *
	 * @remarks Created when `reorderable` is on, before the first message: a screen reader ignores a live region that is inserted already holding text.
	 */
	private ensureAnnouncer(): HTMLElement {
		let region = this.querySelector<HTMLElement>('[data-tag-announcer]');
		if (!region) {
			region = document.createElement('span');
			region.setAttribute('data-tag-announcer', '');
			region.className = 'rui-tag-group__announcer';
			region.setAttribute('aria-live', 'polite');
			this.append(region);
		}
		return region;
	}

	private announce(message: string): void {
		this.ensureAnnouncer().textContent = message;
	}

	private reorderTag({ item, from, to }: SortableChange): void {
		const value = this.getTagValue(item);
		const others = this.getVisibleTags().filter((tag) => tag !== item);
		if (this.derivedItems != null) {
			this.focusAfterRender = value;
			this.derivedItems = this.moveDerivedItem(value, others[to]);
		} else {
			item.parentElement!.insertBefore(item, others[to] ?? null);
			this.roving.focus(item);
		}
		this.reorderEvent.emit({ value, from, to });
	}

	/**
	 * `derivedItems` with the item of `value` placed before the item of `before`, or last when there is none.
	 *
	 * @remarks The indexes of a change count only the visible tags, so they do not address `derivedItems`, which also holds the hidden and disabled ones.
	 */
	private moveDerivedItem(value: string, before: HTMLElement | undefined): RuiTagGroupItem[] {
		const items = this.derivedItems!;
		const moved = items.find((item) => item.value === value)!;
		const rest = items.filter((item) => item !== moved);
		const index = before ? rest.findIndex((item) => item.value === this.getTagValue(before)) : rest.length;
		rest.splice(index, 0, moved);
		return rest;
	}

	private isMultiple(): boolean {
		return this.selectionMode === 'multiple';
	}

	private getSelectedValues(): string[] {
		return this.value;
	}

	private setSelectedValues(values: string[]): void {
		this.value = values;
	}

	private getList(): HTMLElement | null {
		const managed = this.querySelector<HTMLElement>('[data-rui-managed-list]');
		if (managed) {
			return managed;
		}
		if (this.derivedItems != null) {
			return null;
		}

		return this.querySelector<HTMLElement>('[data-tag-list]');
	}

	private getTags(): HTMLElement[] {
		const list = this.getList();
		if (!list) {
			return [];
		}

		return Array.from(list.querySelectorAll<HTMLElement>('[data-tag]'));
	}

	private getVisibleTags(): HTMLElement[] {
		return this.getTags().filter((tag) => !tag.hidden && tag.getAttribute('aria-disabled') !== 'true');
	}

	private getTagValue(tag: HTMLElement): string {
		return tag.getAttribute('data-value') || tag.textContent?.trim() || '';
	}

	private getTagLabel(tag: HTMLElement): string {
		return tag.getAttribute('data-label') || tag.textContent?.trim() || '';
	}

	private ensureTagIds(): void {
		this.getTags().forEach((tag, index) => {
			if (!tag.id) {
				tag.id = `${this.uid}-tag-${index}`;
			}
		});
	}

	private syncList(): void {
		const list = this.getList();
		if (!list) {
			return;
		}

		if (!list.id) {
			list.id = `${this.uid}-list`;
		}

		list.setAttribute('role', 'list');
		list.setAttribute('aria-label', this.label || 'Tags');

		if (this.effectiveDisabled) {
			list.setAttribute('aria-disabled', 'true');
		} else {
			list.removeAttribute('aria-disabled');
		}
	}

	private syncTags(): void {
		const selected = new Set(this.getSelectedValues());
		const tags = this.getTags();
		const visible = new Set(this.getVisibleTags());

		tags.forEach((tag) => {
			tag.setAttribute('role', 'listitem');
			const value = this.getTagValue(tag);
			const isSelected = selected.has(value);
			tag.setAttribute('aria-selected', String(isSelected));
			if (this.effectiveDisabled || !visible.has(tag)) {
				tag.tabIndex = -1;
			}

			const removeButton = tag.querySelector<HTMLButtonElement>('[data-tag-remove]');
			if (removeButton) {
				removeButton.type = 'button';
				removeButton.tabIndex = -1;
				removeButton.disabled = this.effectiveDisabled || this.isTagDisabled(tag);
				removeButton.setAttribute('aria-label', `Remove ${this.getTagLabel(tag)}`);
			}
		});
		if (!this.effectiveDisabled) this.roving.sync();
	}

	private selectTag(tag: HTMLElement): void {
		if (this.effectiveDisabled || this.embedded || this.isTagDisabled(tag)) {
			return;
		}

		const tagValue = this.getTagValue(tag);

		if (this.isMultiple()) {
			const selected = new Set(this.getSelectedValues());
			if (selected.has(tagValue)) {
				selected.delete(tagValue);
			} else {
				selected.add(tagValue);
			}
			this.setSelectedValues([...selected]);
		} else {
			this.value = [tagValue];
		}

		this.syncTags();
		this.commitSelection();
	}

	private isTagDisabled(tag: HTMLElement): boolean {
		return tag.getAttribute('aria-disabled') === 'true';
	}

	private removeTag(tag: HTMLElement): void {
		if (this.effectiveDisabled || this.isTagDisabled(tag)) {
			return;
		}
		const tagValue = this.getTagValue(tag);
		const selected = new Set(this.getSelectedValues());
		selected.delete(tagValue);
		this.setSelectedValues([...selected]);
		this.syncTags();
		this.syncFormValue();
		this.removeEvent.emit({ value: tagValue });
		this.commitSelection();
	}

	private initialize(): void {
		if (this.reorderable) {
			this.ensureAnnouncer();
		}
		this.syncManagedList();
		this.ensureTagIds();
		this.syncList();
		this.syncTags();
	}

	protected override get participatesInForm(): boolean {
		return !this.embedded;
	}

	protected override validationAnchor(): HTMLElement {
		const tags = this.getVisibleTags();
		return tags.find((tag) => tag.tabIndex === 0) ?? tags[0] ?? super.validationAnchor();
	}

	protected override onConnected(): void {
		this.initialize();
		announceControlConnect(this);
	}

	@onUpdated(['value', 'label', 'effectiveDisabled', 'selectionMode', 'embedded', 'derivedItems', 'reorderable'])
	onPropsUpdated(): void {
		if (this.reorderable) {
			this.ensureAnnouncer();
		}
		this.syncManagedList();
		this.syncList();
		this.syncTags();
	}

	/**
	 * Re-read authored `[data-tag]` children after the parent mutates them in place.
	 */
	resync(): void {
		this.ensureTagIds();
		this.syncList();
		this.syncTags();
	}

	/**
	 * Replace authored tags with a CE-owned list. Requires `[data-ref="root"]`.
	 *
	 * @remarks Hides the authored `[data-tag-list]` and sets `value` to every
	 * item. Pass `[]` to clear the managed list.
	 */
	setItems(items: RuiTagGroupItem[]): void {
		this.derivedItems = items;
		this.value = items.map((item) => item.value);
	}

	/**
	 * Imperative twin of the view's `RuiTag` / `RuiTagRemove` markup for
	 * CE-managed items (same `data-*` hooks, classes, and remove icon).
	 */
	private createManagedTag(item: RuiTagGroupItem): HTMLElement {
		const tag = document.createElement('span');
		tag.setAttribute('data-tag', '');
		tag.setAttribute('data-value', item.value);
		tag.setAttribute('data-label', item.label);
		tag.className = 'rui-tag';
		tag.textContent = item.label;
		tag.setAttribute('aria-label', item.label);

		const remove = document.createElement('button');
		remove.type = 'button';
		remove.setAttribute('data-tag-remove', '');
		remove.className = 'rui-tag__remove';
		remove.setAttribute('aria-label', `Remove ${item.label}`);

		remove.append(createRuiIconX());
		tag.append(remove);

		return tag;
	}

	private syncManagedList(): void {
		const root = this.querySelector<HTMLElement>('[data-ref="root"]');
		if (!root || this.derivedItems == null) {
			return;
		}

		const authored = root.querySelector<HTMLElement>('[data-tag-list]:not([data-rui-managed-list])');
		authored?.toggleAttribute('hidden', true);

		let managed = root.querySelector<HTMLElement>('[data-rui-managed-list]');
		if (this.derivedItems.length === 0) {
			managed?.remove();
			return;
		}

		if (!managed) {
			managed = document.createElement('div');
			managed.setAttribute('data-tag-list', '');
			managed.setAttribute('data-rui-managed-list', '');
			managed.className = 'rui-tag-group__list';
			root.appendChild(managed);
		}

		managed.replaceChildren(...this.derivedItems.map((item) => this.createManagedTag(item)));

		this.ensureTagIds();
		this.syncList();
		this.syncTags();
		if (this.focusAfterRender !== null) {
			const moved = this.getTags().find((tag) => this.getTagValue(tag) === this.focusAfterRender)!;
			this.focusAfterRender = null;
			this.roving.focus(moved);
		}
	}

	@onEvent({ selector: '[data-tag]', type: 'click' })
	onTagClick(event: Event): void {
		const target = event.target as HTMLElement;
		if (target.closest('[data-tag-remove]')) {
			return;
		}

		const tag = target.closest<HTMLElement>('[data-tag]');
		if (tag && this.contains(tag)) {
			this.selectTag(tag);
		}
	}

	@onEvent({ selector: '[data-tag-remove]', type: 'click' })
	onRemoveClick(event: Event): void {
		event.stopPropagation();
		const button = event.target as HTMLElement;
		const tag = button.closest<HTMLElement>('[data-tag]');
		if (tag && this.contains(tag)) {
			this.removeTag(tag);
		}
	}

	@onEvent({ selector: '[data-tag]', type: 'keydown' })
	onTagKeydown(event: KeyboardEvent): void {
		if (event.defaultPrevented || this.effectiveDisabled) {
			return;
		}
		const current = (event.target as HTMLElement).closest<HTMLElement>('[data-tag]');
		if (!current || this.sortable.getState() !== null) {
			return;
		}

		if (event.key === ' ' && this.reorderable) {
			return;
		}

		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			if (!this.embedded) {
				this.selectTag(current);
			}
			return;
		}

		if (event.key === 'Backspace' || event.key === 'Delete') {
			const removeButton = current.querySelector('[data-tag-remove]');
			if (removeButton && !this.isTagDisabled(current)) {
				event.preventDefault();
				this.removeTag(current);
			}
			return;
		}
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-tag-group': RuiTagGroup;
	}
}
