import { isServer } from '@ecopages/radiant/is-server';
import { createRuiIconX } from '@/lib/icons/x';
import { needsUniqueId, uniqueId } from '@/lib/unique-id';
import type { Controller } from '../../../controllers/controller';
import { formatRemoveLabel } from './remove-label';
import { EventListenerController } from '../../../controllers/event-listener-controller';
import { MutationController } from '../../../controllers/mutation-controller';
import { RovingController } from '../../../controllers/roving-controller';

/** A chip a parent paints for one selected value. */
export type ChipItem = { value: string; label: string };

/** The chip's DOM twin of the view's `RuiTag` and `RuiTagRemove`: the same `data-*` hooks, classes and remove icon. */
export function createManagedTag(item: ChipItem, removeLabel?: string | null): HTMLElement {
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
	remove.setAttribute('aria-label', formatRemoveLabel(removeLabel, item.label));

	remove.append(createRuiIconX());
	tag.append(remove);

	return tag;
}

type HeldFocus = { values: Array<string | null>; index: number; onRemove: boolean };

export type ChipListConfig = {
	/** The `[data-tag-group]` node the parent's view stamped around its chips. */
	getContainer: () => HTMLElement | null;
	isDisabled: () => boolean;
	/** Where focus goes when the chip that held it is removed and no chip is left. */
	getFocusFallback: () => HTMLElement | null;
};

/**
 * The chips a select or combobox paints for its selected values, without a custom element of their own.
 *
 * @remarks A parent that owns its selection paints its chips itself, so no chip host sits inside its form: a host
 * would be form-associated. It replaces the authored `[data-tag-list]` with a managed one, and dispatches a bubbling
 * `rui-remove` event from the container when a chip is removed, by its remove button or with Backspace or Delete.
 * The parent updates its value and paints the chips again, and focus that sat on a chip or its remove button follows
 * the value, or moves
 * to the next chip, the previous one or the parent's fallback. The container may arrive after the parent connected,
 * so `sync()` attaches the listeners.
 */
export class ChipList implements Controller {
	private readonly uid = uniqueId('rui-chips');
	private readonly roving: RovingController;
	private readonly listener: EventListenerController<HTMLElement, 'click' | 'keydown'>;
	private readonly labelObserver: MutationController;

	constructor(private readonly config: ChipListConfig) {
		this.roving = new RovingController({
			getItems: () => this.getTags(),
			getTarget: config.getContainer,
			getEnabled: () => !config.isDisabled(),
		});
		this.labelObserver = new MutationController({
			getTarget: config.getContainer,
			options: { attributes: true, attributeFilter: ['data-label', 'data-remove-label'] },
			onMutate: () => {
				this.labelList();
				this.labelRemoveButtons();
			},
		});
		this.listener = new EventListenerController<HTMLElement, 'click' | 'keydown'>({
			getTarget: config.getContainer,
			type: ['click', 'keydown'],
			listener: (event) => {
				if (event instanceof KeyboardEvent) {
					this.onKeydown(event);
				} else {
					this.onClick(event);
				}
			},
		});
	}

	attach(): void {
		this.roving.attach();
		this.listener.attach();
		this.labelObserver.attach();
	}

	destroy(): void {
		this.roving.destroy();
		this.listener.destroy();
		this.labelObserver.destroy();
	}

	getContainer(): HTMLElement | null {
		return this.config.getContainer();
	}

	/**
	 * Paints `items` as chips, replacing the authored list.
	 *
	 * @remarks The server keeps the chips the view stamped, so nothing is painted there.
	 */
	sync(items: ChipItem[]): void {
		const container = this.config.getContainer();
		if (isServer || !container) {
			return;
		}
		this.attach();
		const heldFocus = this.focusedChip(container);
		container
			.querySelector<HTMLElement>('[data-tag-list]:not([data-rui-managed-list])')
			?.toggleAttribute('hidden', true);
		let list = container.querySelector<HTMLElement>('[data-rui-managed-list]');
		if (items.length === 0) {
			list?.remove();
			if (heldFocus) {
				this.restoreFocus(heldFocus);
			}
			return;
		}
		if (!list) {
			list = document.createElement('div');
			list.setAttribute('data-tag-list', '');
			list.setAttribute('data-rui-managed-list', '');
			list.className = 'rui-tag-group__list';
			container.append(list);
		}
		list.setAttribute('role', 'list');
		this.labelList();
		if (this.config.isDisabled()) {
			list.setAttribute('aria-disabled', 'true');
		} else {
			list.removeAttribute('aria-disabled');
		}
		const removeLabel = container.getAttribute('data-remove-label');
		list.replaceChildren(...items.map((item) => createManagedTag(item, removeLabel)));
		this.syncTags();
		if (heldFocus) {
			this.restoreFocus(heldFocus);
		}
	}

	/** Names the painted list from the `data-label` of its container. */
	private labelList(): void {
		const container = this.config.getContainer();
		container
			?.querySelector('[data-rui-managed-list]')
			?.setAttribute('aria-label', container.getAttribute('data-label') || 'Tags');
	}

	/** Names the painted chips' remove buttons from the `data-remove-label` of their container. */
	private labelRemoveButtons(): void {
		const removeLabel = this.config.getContainer()?.getAttribute('data-remove-label');
		for (const tag of this.getTags()) {
			tag.querySelector('[data-tag-remove]')?.setAttribute(
				'aria-label',
				formatRemoveLabel(removeLabel, tag.getAttribute('data-label') ?? ''),
			);
		}
	}

	/**
	 * The values of the chips in order, the position of the one that holds focus and whether its remove button does,
	 * or `null` when focus is elsewhere.
	 *
	 * @remarks The chips are those of the list that holds focus: the authored one, on the first paint, has the tab stops.
	 */
	private focusedChip(container: HTMLElement): HeldFocus | null {
		const focused = document.activeElement;
		const list = focused?.closest('[data-tag-list]');
		if (!list || !container.contains(list)) {
			return null;
		}
		const tags = Array.from(list.querySelectorAll<HTMLElement>('[data-tag]'));
		const index = tags.findIndex((tag) => tag.contains(focused));
		if (index === -1) {
			return null;
		}
		return {
			values: tags.map((tag) => tag.getAttribute('data-value')),
			index,
			onRemove: focused!.closest('[data-tag-remove]') !== null,
		};
	}

	/**
	 * Gives focus back after the chips were painted again: to the chip that still stands for the same value, or its
	 * remove button, else to the nearest chip after it that survived, else the nearest one before it, else the fallback.
	 */
	private restoreFocus({ values, index, onRemove }: HeldFocus): void {
		const tags = this.getTags();
		const survivor = (position: number) => tags.find((tag) => tag.getAttribute('data-value') === values[position]);
		const same = survivor(index);
		let target: HTMLElement | null | undefined = same;
		for (let position = index + 1; !target && position < values.length; position++) {
			target = survivor(position);
		}
		for (let position = index - 1; !target && position >= 0; position--) {
			target = survivor(position);
		}
		target ??= this.config.getFocusFallback();
		if (!target || this.config.isDisabled()) {
			return;
		}
		if (!tags.includes(target)) {
			target.focus();
			return;
		}
		this.roving.focus(target);
		if (onRemove && target === same) {
			target.querySelector<HTMLElement>('[data-tag-remove]')!.focus();
		}
	}

	private syncTags(): void {
		const disabled = this.config.isDisabled();
		this.getTags().forEach((tag, index) => {
			if (needsUniqueId(tag)) tag.id = `${this.uid}-tag-${index}`;
			tag.setAttribute('role', 'listitem');
			tag.setAttribute('data-selected', '');
			if (disabled) tag.tabIndex = -1;
			const remove = tag.querySelector<HTMLButtonElement>('[data-tag-remove]');
			if (remove) {
				remove.tabIndex = -1;
				remove.disabled = disabled;
			}
		});
		if (!disabled) this.roving.sync();
	}

	private getTags(): HTMLElement[] {
		const list = this.config.getContainer()?.querySelector<HTMLElement>('[data-rui-managed-list]');
		return list ? Array.from(list.querySelectorAll<HTMLElement>('[data-tag]')) : [];
	}

	private remove(tag: HTMLElement): void {
		const value = tag.getAttribute('data-value');
		if (value) {
			this.config
				.getContainer()
				?.dispatchEvent(new CustomEvent('rui-remove', { bubbles: true, composed: true, detail: { value } }));
		}
	}

	private onClick(event: Event): void {
		const target = event.target instanceof Element ? event.target : null;
		const tag = target?.closest<HTMLElement>('[data-tag]');
		if (!tag || !target?.closest('[data-tag-remove]')) {
			return;
		}
		event.stopPropagation();
		if (!this.config.isDisabled()) this.remove(tag);
	}

	/** @remarks Enter and Space on a remove button are left to the button, which clicks itself. */
	private onKeydown(event: KeyboardEvent): void {
		const tag = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-tag]') : null;
		if (!tag || event.defaultPrevented || this.config.isDisabled()) {
			return;
		}
		if (event.key === 'Enter' || event.key === ' ') {
			if (!(event.target as Element).closest('[data-tag-remove]')) event.preventDefault();
		} else if (event.key === 'Backspace' || event.key === 'Delete') {
			event.preventDefault();
			this.remove(tag);
		}
	}
}
