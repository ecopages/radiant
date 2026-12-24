import type { JSX_PROPS } from '@ecopages/jsx';
import { customElement, event, onEvent, onUpdated, prop, state } from '@ecopages/radiant';
import type { EventEmitter } from '@ecopages/radiant/tools/event-emitter';
import { needsUniqueId, uniqueId } from '@/lib/unique-id';
import { createRovingController } from '../../../controllers/roving-controller';
import { createSelectionController } from '../../../controllers/selection-controller';
import { createSortableController, type SortableChange } from '../../../controllers/sortable-controller';
import { createAnnouncerController } from '../../../controllers/announcer-controller';
import { createMutationController } from '../../../controllers/mutation-controller';
import { multiValuePropOptions, type ViewMultiValue } from '@/lib/multi-value';
import { announceControlConnect, registerCatalogControl } from '@/lib/form/control-protocol';
import { stringArrayValueAdapter } from '@/lib/form/value-adapters';
import { createManagedTag } from '../shared/chip-list';
import { formatRemoveLabel } from '../shared/remove-label';
import { MultiValueFormControl } from '../shared/multi-value-form-control';
import { syncRequiredDescription } from '../shared/required-description';
import { syncSelectedDescription } from './selected-description';

/**
 * The `aria-description` the author of a selected tag gave it, and the one a tag group wrote over it. Shared by every
 * group, so a tag moved to another one keeps its authored text.
 */
const selectedDescriptions = new WeakMap<HTMLElement, SelectedDescription>();

type SelectedDescription = { authored: string | null; written: string | null };

/** The record of a tag that server markup already marked selected: its authored text is what follows `Selected`. */
function readServerDescription(written: string | null): SelectedDescription {
	return { authored: written?.replace(/^Selected(?:, |$)/, '') || null, written };
}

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
	/** Template for the remove button names, where `{label}` is the tag's label. Default: `'Remove {label}'`. */
	removeLabel?: string;
	disabled?: boolean;
	selectionMode?: RuiTagGroupSelectionMode;
	/** Lets tags be reordered by pointer drag, or by keyboard: Space lifts, arrows move, Space or Enter drops, Escape cancels. */
	reorderable?: boolean;
};

export type RuiTagGroupRemoveDetail = { value: string };
/** `from` and `to` are indexes among the tags that take part in keyboard movement (not `hidden`, not `aria-disabled`). */
export type RuiTagGroupReorderDetail = { value: string; from: number; to: number };

registerCatalogControl('rui-tag-group', stringArrayValueAdapter);

/**
 * `<rui-tag-group>` — a focusable list of tags with optional selection and removal.
 *
 * The custom element is a behavior host: it does not render tag markup. Import the
 * script and place any light-DOM children that match the contract below, or use
 * `RuiTagGroup` / `RuiTagList` / `RuiTag`, which stamp the same targets.
 *
 * Select and Combobox paint their own selected chips without this host, so the chips never join a form.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-tag-list]` — list container. Host sets `id`, `role="list"`, `aria-label`
 *   (from `label`, fallback `Tags`), `aria-disabled` when `disabled`, and, while the group or its field is required,
 *   lists a hidden `Required` text it appends to itself in `aria-describedby`, keeping the ids already there.
 * - `[data-tag]` — one item, descendant of the list. Host sets `id` when missing,
 *   `role="listitem"` and roving `tabIndex`, and on a selected one `data-selected` and an `aria-description` that starts with "Selected".
 *   A selected tag with an `aria-describedby`, which overrides `aria-description`, also lists a hidden `Selected` text
 *   there, first; the host appends that text to itself.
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
 * `data-selected`, or `tabIndex` on tags — the host owns those.
 *
 * Nested hosts: none.
 *
 * @see https://react-aria.adobe.com/TagGroup
 * @element rui-tag-group
 * @attr {string} value - Comma-separated selected values in markup; the property is `string[]`. Default: `[]`.
 * @attr {string} name - Name used for native submission and field registration. Default: `''`.
 * @attr {string} label - Accessible name for the tag list.
 * @attr {string} remove-label - Template for the remove button names, where `{label}` is the tag's label. Default: `Remove {label}`.
 * @attr {boolean} required - Requires at least one selected value. Default: `false`.
 * @attr {string} required-message - Validation message for an empty required selection. Default: `Select at least one option.`
 * @attr {boolean} disabled - Disable selection and removal. Default: `false`.
 * @attr {('single'|'multiple')} selection-mode - Allow one or many selected tags. Default: `multiple`.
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
 * A named standalone tag group submits one entry per selected value and supports native reset and restore.
 *
 * In `multiple` mode, Shift+click and Shift with an arrow, Home or End select the range from the last tag chosen
 * or toggled, and Ctrl/Cmd+A selects every enabled tag (`SelectionController`).
 *
 * With `reorderable`, tags reorder through `SortableController`. Press and drag a tag, or focus it and press Space
 * to lift it, arrows to move, Space or Enter to drop and Escape to cancel; the host moves the node (or reorders the
 * `setItems()` list), focuses it, and emits `rui-reorder`. Space lifts instead of selecting, so selection stays on
 * click and Enter. `value` is the selection and does not change with the order: read the order from the DOM or from
 * `rui-reorder`. Steps are announced through the polite region of an `AnnouncerController`, which the host appends
 * to itself while `reorderable` is on, so a repeated step, such as a second cancel, is announced again. While a tag is lifted the arrows belong to the sort, not to roving focus.
 */
@customElement('rui-tag-group')
export class RuiTagGroup extends MultiValueFormControl {
	declare readonly [JSX_PROPS]?: RuiTagGroupProps;

	@prop({ ...multiValuePropOptions, defaultValue: [] })
	value: string[];
	@prop({ type: String, defaultValue: '' }) label: string;
	@prop({ type: String, attribute: 'remove-label', defaultValue: '' }) removeLabel: string;
	@prop({ type: String, attribute: 'selection-mode', defaultValue: 'multiple' })
	selectionMode: RuiTagGroupSelectionMode;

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
		onMove: (tag, event) => this.selection.move(tag, event),
	});
	private readonly selection = createSelectionController(this, {
		getItems: () => this.getTags().filter((tag) => !tag.hidden),
		getValue: () => this.value,
		getMode: () => this.selectionMode,
		getValueOf: (tag) => this.getTagValue(tag),
		isSelectable: (tag) => !this.isTagDisabled(tag),
		getTarget: (): HTMLElement => this,
		getEnabled: () => !this.effectiveDisabled && this.sortable.getState() === null,
		onChange: (values) => {
			this.value = values;
			this.syncTags();
			this.commitSelection();
		},
	});
	private readonly sortable = createSortableController(this, {
		getContainer: () => this,
		getItems: () => this.getVisibleTags(),
		axis: 'both',
		liftKeys: [' '],
		getEnabled: () => this.reorderable && !this.effectiveDisabled,
		getLabel: (tag) => this.getTagLabel(tag),
		announce: (message) => this.announcer.announce(message),
		onChange: (change) => this.reorderTag(change),
	});

	/** @remarks Its regions exist only while `reorderable` is on, prepared before the first reorder message. */
	private readonly announcer = createAnnouncerController(this, {
		getContainer: () => (this.reorderable ? this : null),
	});

	/** @remarks A view that renders a tag's description again drops the `Selected` this host put in front of it. */
	constructor() {
		super();
		createMutationController(this, {
			getTarget: () => this,
			options: { subtree: true, attributeFilter: ['aria-description', 'aria-describedby'] },
			onMutate: () => this.syncTags(),
		});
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

	/** @remarks An id does not follow the tag's place, as tags come and go and each keeps the id it has. */
	private ensureTagIds(): void {
		for (const tag of this.getTags()) {
			if (needsUniqueId(tag)) {
				tag.id = uniqueId('rui-tag');
			}
		}
	}

	private syncList(): void {
		const list = this.getList();
		if (!list) {
			return;
		}

		if (needsUniqueId(list)) {
			list.id = `${this.uid}-list`;
		}

		list.setAttribute('role', 'list');
		list.setAttribute('aria-label', this.label || 'Tags');

		if (this.effectiveDisabled) {
			list.setAttribute('aria-disabled', 'true');
		} else {
			list.removeAttribute('aria-disabled');
		}
		syncRequiredDescription(this, list);
	}

	private syncTags(): void {
		const selected = new Set(this.value);
		const tags = this.getTags();
		const visible = new Set(this.getVisibleTags());

		tags.forEach((tag) => {
			tag.setAttribute('role', 'listitem');
			const value = this.getTagValue(tag);
			this.syncSelected(tag, selected.has(value));
			if (this.effectiveDisabled || !visible.has(tag)) {
				tag.tabIndex = -1;
			}

			const removeButton = tag.querySelector<HTMLButtonElement>('[data-tag-remove]');
			if (removeButton) {
				removeButton.type = 'button';
				removeButton.tabIndex = -1;
				removeButton.disabled = this.effectiveDisabled || this.isTagDisabled(tag);
				removeButton.setAttribute('aria-label', formatRemoveLabel(this.removeLabel, this.getTagLabel(tag)));
			}
		});
		if (!this.effectiveDisabled) this.roving.sync();
	}

	/**
	 * @remarks `listitem` does not support `aria-selected` (WAI-ARIA 1.2), so a selected tag says so in its description,
	 * before the one its author gave it, which comes back when the tag is deselected. A description other than the one
	 * written here is the author's. `aria-describedby` overrides `aria-description`, so it says so there too
	 * ({@link syncSelectedDescription}).
	 */
	private syncSelected(tag: HTMLElement, selected: boolean): void {
		const current = tag.getAttribute('aria-description');
		const previous =
			selectedDescriptions.get(tag) ??
			(tag.hasAttribute('data-selected') ? readServerDescription(current) : undefined);
		tag.toggleAttribute('data-selected', selected);
		syncSelectedDescription(this, tag, selected);
		const authored = previous && current === previous.written ? previous.authored : current;

		if (selected) {
			const written = authored ? `Selected, ${authored}` : 'Selected';
			selectedDescriptions.set(tag, { authored, written });
			if (current !== written) tag.setAttribute('aria-description', written);
			return;
		}
		if (!previous) return;
		selectedDescriptions.delete(tag);
		if (authored) tag.setAttribute('aria-description', authored);
		else tag.removeAttribute('aria-description');
	}

	private isTagDisabled(tag: HTMLElement): boolean {
		return tag.getAttribute('aria-disabled') === 'true';
	}

	private removeTag(tag: HTMLElement): void {
		if (this.effectiveDisabled || this.isTagDisabled(tag)) {
			return;
		}
		const tagValue = this.getTagValue(tag);
		this.value = this.value.filter((value) => value !== tagValue);
		this.syncTags();
		this.syncFormValue();
		this.removeEvent.emit({ value: tagValue });
		this.commitSelection();
	}

	private initialize(): void {
		this.announcer.prepare();
		this.syncManagedList();
		this.ensureTagIds();
		this.syncList();
		this.syncTags();
	}

	protected override validationAnchor(): HTMLElement {
		const tags = this.getVisibleTags();
		return tags.find((tag) => tag.tabIndex === 0) ?? tags[0] ?? super.validationAnchor();
	}

	protected override onConnected(): void {
		this.initialize();
		announceControlConnect(this);
	}

	@onUpdated([
		'value',
		'label',
		'removeLabel',
		'required',
		'effectiveDisabled',
		'selectionMode',
		'derivedItems',
		'reorderable',
	])
	onPropsUpdated(): void {
		this.announcer.prepare();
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
	 * @remarks A new managed list announces itself as a part that connected, so a surrounding `rui-field` moves the
	 * label, description and error onto it.
	 */
	private syncManagedList(): void {
		const root = this.querySelector<HTMLElement>('[data-ref="root"]');
		if (!root || this.derivedItems == null) {
			return;
		}

		const authored = root.querySelector<HTMLElement>('[data-tag-list]:not([data-rui-managed-list])');
		authored?.toggleAttribute('hidden', true);

		let managed = root.querySelector<HTMLElement>('[data-rui-managed-list]');
		const added = !managed;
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

		managed.replaceChildren(...this.derivedItems.map((item) => createManagedTag(item, this.removeLabel)));

		this.ensureTagIds();
		this.syncList();
		this.syncTags();
		if (added) {
			announceControlConnect(managed);
		}
		if (this.focusAfterRender !== null) {
			const moved = this.getTags().find((tag) => this.getTagValue(tag) === this.focusAfterRender)!;
			this.focusAfterRender = null;
			this.roving.focus(moved);
		}
	}

	@onEvent({ selector: '[data-tag]', type: 'click' })
	onTagClick(event: MouseEvent): void {
		const target = event.target as HTMLElement;
		if (target.closest('[data-tag-remove]')) {
			return;
		}

		const tag = target.closest<HTMLElement>('[data-tag]');
		if (tag && this.contains(tag)) {
			this.selection.click(tag, event);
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
			this.selection.activate(current);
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
