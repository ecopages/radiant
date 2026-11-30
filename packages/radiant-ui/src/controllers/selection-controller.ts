import { bindController, type Controller, type ControllerHost } from './controller';
import { closestItem } from './closest-item';
import { HotkeyController } from './hotkey-controller';
import { extendSelection, toggleSelection, type SelectionMode } from '@/lib/selection';

/** Why a `SelectionController` changed the selection. */
export type SelectionChangeReason = 'choose' | 'toggle' | 'extend' | 'select-all' | 'clear';

/** What `onChange` gets besides the new values. */
export type SelectionChangeDetail = {
	reason: SelectionChangeReason;
	/** The item the user acted on; absent for select all and clear. */
	item?: HTMLElement;
};

/** The items, value and callbacks of a `SelectionController`. */
export type SelectionControllerConfig = {
	/** The items in order, read on every call. Leave out the ones the user cannot reach, such as hidden ones. */
	getItems: () => HTMLElement[];
	/** The selected values, read on every call: the component owns them. */
	getValue: () => readonly string[];
	getMode: () => SelectionMode;
	/** The value an item stands for, such as its `data-value`. */
	getValueOf: (item: HTMLElement) => string;
	/** Return `false` for an item the user cannot select or deselect, such as a disabled one. Default: all can. */
	isSelectable?: (item: HTMLElement) => boolean;
	/**
	 * Where Ctrl/Cmd+A is heard: the host (`() => this`) or an inner element. The key selects all only when it is
	 * pressed on an item. Omit to leave select all to the component (`selectAll()`).
	 */
	getTarget?: () => HTMLElement | null;
	/** Return `false` to ignore input, such as while the component is disabled or a parent owns its selection. */
	getEnabled?: () => boolean;
	/** Called with the new values when an input changed them. The component stores them and writes `aria-selected`. */
	onChange: (values: string[], detail: SelectionChangeDetail) => void;
};

const NAVIGATION_KEYS: ReadonlySet<string> = new Set([
	'ArrowUp',
	'ArrowDown',
	'ArrowLeft',
	'ArrowRight',
	'Home',
	'End',
	'PageUp',
	'PageDown',
]);

function sameValues(a: readonly string[], b: readonly string[]): boolean {
	return a.length === b.length && a.every((value, index) => value === b[index]);
}

/**
 * Single and multiple selection over a collection: choose, toggle, extend a range from an anchor and select all.
 *
 * @remarks
 * Maps input to the selection helpers and holds the anchor, the item a range starts from. A plain click chooses
 * the item in single mode and toggles it in multiple mode, so a multiple selection works on touch without a
 * modifier key; Ctrl/Cmd+click toggles too. Shift+click, and Shift with an arrow, Home, End, PageUp or PageDown
 * passed to `move()`, select the range from the anchor to the item and keep what was selected when the anchor was
 * set, so moving back shrinks the range. Choosing or toggling sets the anchor; extending does not. Ctrl/Cmd+A on
 * an item under `getTarget()` selects every selectable item. Extending and select all happen only in multiple
 * mode.
 *
 * The controller writes no attribute: the component keeps `value`, writes `aria-selected` and owns Space, Enter
 * and its click handling, and calls `click()`, `move()`, `activate()`, `toggle()` or `choose()` from them. With a
 * `RovingController`, call `move(item, event)` from its `onMove`: roving has already moved focus (mirrored in a
 * right-to-left layout), and a typed character with Shift, which typeahead also reports, does not extend.
 */
export class SelectionController implements Controller {
	private anchor: string | null = null;
	private base: readonly string[] = [];
	private emitted: readonly string[] | null = null;
	private readonly hotkeys: HotkeyController;

	constructor(private readonly config: SelectionControllerConfig) {
		this.hotkeys = new HotkeyController({
			getTarget: () => config.getTarget?.() ?? null,
			hotkeys: [{ keys: 'mod+a', handler: (event) => this.onSelectAllKey(event) }],
		});
	}

	attach(): void {
		this.hotkeys.attach();
	}

	destroy(): void {
		this.hotkeys.destroy();
		this.anchor = null;
	}

	/** The value a range starts from, or `null` before the first choose or toggle. */
	getAnchor(): string | null {
		return this.anchor;
	}

	/** Routes a click on `item`: Shift extends in multiple mode, any other click activates. */
	click(item: HTMLElement, event: MouseEvent): void {
		if (event.shiftKey && this.config.getMode() === 'multiple') {
			this.extend(item);
		} else {
			this.activate(item);
		}
	}

	/** Chooses `item` in single mode and toggles it in multiple mode: a click, or Enter and Space in a list. */
	activate(item: HTMLElement): void {
		if (this.config.getMode() === 'multiple') {
			this.toggle(item);
		} else {
			this.choose(item);
		}
	}

	/** Extends the selection to `item` when focus moved there by a navigation key with Shift held. */
	move(item: HTMLElement, event: KeyboardEvent): void {
		if (event.shiftKey && NAVIGATION_KEYS.has(event.key)) {
			this.extend(item);
		}
	}

	/** Makes `item` the only selected value and the anchor. */
	choose(item: HTMLElement): void {
		if (this.config.getMode() === 'none' || !this.canSelect(item)) {
			return;
		}
		const next = [this.config.getValueOf(item)];
		this.setAnchor(item, next);
		this.commit(next, { reason: 'choose', item });
	}

	/** Adds or removes `item` (in single mode, selects it or clears the selection) and makes it the anchor. */
	toggle(item: HTMLElement): void {
		if (!this.canSelect(item)) {
			return;
		}
		const value = this.config.getValueOf(item);
		const next = toggleSelection(this.config.getValue(), value, this.config.getMode());
		this.setAnchor(item, next);
		this.commit(next, { reason: 'toggle', item });
	}

	/**
	 * Selects the range from the anchor to `item`, on top of what was selected when the anchor was set.
	 *
	 * @remarks Multiple mode only. Without an anchor, or when the value changed since this controller last set it,
	 * the current value becomes the base and, without an anchor, `item` starts the range. A selected value the user
	 * cannot change, such as an item disabled after it was selected, stays selected.
	 */
	extend(item: HTMLElement): void {
		if (this.config.getMode() !== 'multiple' || !this.isEnabled()) {
			return;
		}
		const current = this.config.getValue();
		if (!this.emitted || !sameValues(this.emitted, current)) {
			this.base = current;
		}
		const selectable = this.selectableValue();
		const locked = current.filter((value) => !selectable(value) && !this.base.includes(value));
		const order = this.config.getItems().map((candidate) => this.config.getValueOf(candidate));
		const next = extendSelection(order, this.anchor, this.config.getValueOf(item), [...this.base, ...locked], {
			additive: true,
			selectable,
		});
		this.anchor ??= this.config.getValueOf(item);
		this.commit(next, { reason: 'extend', item });
	}

	/**
	 * Selects every selectable item, keeping selected values that are not items. Multiple mode only.
	 *
	 * @remarks The result becomes the base of the next range, so a later Shift+click starts from it.
	 */
	selectAll(): void {
		if (this.config.getMode() !== 'multiple' || !this.isEnabled()) {
			return;
		}
		const next = [...this.config.getValue()];
		const present = new Set(next);
		const selectable = this.selectableValue();
		for (const item of this.config.getItems()) {
			const value = this.config.getValueOf(item);
			if (selectable(value) && !present.has(value)) {
				present.add(value);
				next.push(value);
			}
		}
		this.base = next;
		this.commit(next, { reason: 'select-all' });
	}

	/**
	 * Deselects every selectable item, keeping the selected values the user cannot change.
	 *
	 * @remarks The result becomes the base of the next range, so a later Shift+click does not bring back what was
	 * cleared.
	 */
	clear(): void {
		if (!this.isEnabled()) {
			return;
		}
		const selectable = this.selectableValue();
		this.base = this.config.getValue().filter((value) => !selectable(value));
		this.commit(this.base, { reason: 'clear' });
	}

	private onSelectAllKey(event: KeyboardEvent): boolean {
		const items = this.config.getItems();
		if (
			this.config.getMode() !== 'multiple' ||
			!this.isEnabled() ||
			!closestItem(event.target, items, this.config.getTarget?.() ?? null)
		) {
			return false;
		}
		this.selectAll();
		return true;
	}

	private isEnabled(): boolean {
		return this.config.getEnabled?.() !== false;
	}

	private canSelect(item: HTMLElement): boolean {
		return this.isEnabled() && (this.config.isSelectable?.(item) ?? true);
	}

	/** A value is selectable when no item stands for it, or its item is. */
	private selectableValue(): (value: string) => boolean {
		const { isSelectable } = this.config;
		if (!isSelectable) {
			return () => true;
		}
		const items = new Map(this.config.getItems().map((item) => [this.config.getValueOf(item), item]));
		return (value) => {
			const item = items.get(value);
			return !item || isSelectable(item);
		};
	}

	private setAnchor(item: HTMLElement, base: readonly string[]): void {
		this.anchor = this.config.getValueOf(item);
		this.base = base;
	}

	/** Reports `values` unless they are the current ones, and remembers them to notice a change made elsewhere. */
	private commit(values: readonly string[], detail: SelectionChangeDetail): void {
		this.emitted = values;
		if (!sameValues(values, this.config.getValue())) {
			this.config.onChange([...values], detail);
		}
	}
}

/**
 * Creates a `SelectionController` that attaches when `host` connects and is destroyed when it disconnects.
 *
 * @example
 * ```ts
 * // in a RadiantElement subclass
 * private readonly selection = createSelectionController(this, {
 *   getItems: () => this.getOptions(),
 *   getValue: () => this.value,
 *   getMode: () => this.selectionMode,
 *   getValueOf: (option) => option.dataset.value ?? '',
 *   getTarget: () => this,
 *   onChange: (values) => { this.value = values; },
 * });
 * // call this.selection.click(option, event) on click and this.selection.move(option, event) from roving onMove
 * ```
 */
export function createSelectionController(
	host: ControllerHost,
	config: SelectionControllerConfig,
): SelectionController {
	return bindController(host, new SelectionController(config));
}
