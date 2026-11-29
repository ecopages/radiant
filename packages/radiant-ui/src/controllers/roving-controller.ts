import {
	isRovingKeyIgnored,
	isTextEntry,
	navigateRovingTabindex,
	type RovingNavResult,
	type RovingOrientation,
} from './roving-tabindex';
import { bindController, type Controller, type ControllerHost } from './controller';
import { closestItem } from './closest-item';
import { logicalArrowKey } from './direction';
import { EventListenerController } from './event-listener-controller';
import { createTypeahead, isTypeaheadKey, type Typeahead, type TypeaheadOptions } from '@/lib/typeahead';

/** Turns on type-to-find for a `RovingController`. */
export type RovingTypeaheadConfig = TypeaheadOptions & {
	/** The text an item is found by, such as its `data-label` or trimmed text content. */
	getLabel: (item: HTMLElement) => string;
};

/** The items, key target, orientation and callbacks of a `RovingController`. */
export type RovingControllerConfig = {
	/** Read on every event and sync, so the collection can change (hidden, disabled or added items) without telling the controller. */
	getItems: () => HTMLElement[];
	/** The element that receives `keydown` and `focusin`: the host (`() => this`) or an inner element. */
	getTarget: () => HTMLElement | null;
	/** Which arrows move the active item, with Home and End. `none` handles no keys and leaves them to the component. Default `horizontal`. */
	orientation?: RovingOrientation | 'none';
	/** Wrap past the first or last item. Default `true`. */
	wrap?: boolean;
	/** Return `false` to ignore keys and focus, such as an embedded collection whose owner handles focus. */
	getEnabled?: () => boolean;
	/** Called after a key moved focus to `item`, so the component can select it or open its menu. */
	onMove?: (item: HTMLElement, event: KeyboardEvent) => void;
	/**
	 * Type-to-find: a typed character moves focus to the next item whose label starts with it, and characters typed
	 * quickly match a prefix (`createTypeahead`). Off when omitted.
	 *
	 * @remarks Never runs for a key pressed in a text field, with Alt, Ctrl or Meta held, or already handled by the
	 * component (`defaultPrevented`). A match moves focus like an arrow key: it calls `onMove` and prevents the default.
	 */
	typeahead?: RovingTypeaheadConfig;
};

/**
 * Roving tabindex for a collection: one item is tabbable, arrows and Home/End move focus between items.
 *
 * @remarks
 * Owns the active item and the `tabindex` of every item `getItems()` returns (`0` for the active one, `-1` for
 * the rest), and listens on `getTarget()` for `keydown` and `focusin`. Focus entering an item makes it the active
 * one, so a click or a programmatic `focus()` moves the tab stop too. The pure functions it composes live in
 * `controllers/roving-tabindex` and stay usable alone.
 *
 * Selection is the component's: moving focus does not select. Use `onMove` to select on move (tabs with automatic
 * activation, a single-select listbox). Only the arrows of the configured axis and Home/End are consumed
 * (`preventDefault`), so Enter, Space and expand/collapse keys stay with the component; typed characters too, unless
 * `typeahead` is set. A key pressed on
 * an element that is not an item, or inside a nested collection, is ignored. So is a key pressed with Alt, Ctrl or
 * Meta held, and one pressed in an input, textarea, select or contenteditable element that is not itself an item
 * (`isRovingKeyIgnored`); Shift does not ignore it. With `orientation: 'horizontal'`, Left and Right are mirrored
 * when the target lays out right to left (`isRtl`), so Left moves to the next item; `resolveNext` can override it.
 *
 * The constructor reads nothing. `sync()` is not called on `attach()` because core runs connected callbacks before
 * attributes and children settle: call it from `onConnected` and whenever the items or the preferred active item
 * change. `destroy()` removes the listeners and forgets the active item but leaves `tabindex` as it is.
 *
 * Two-dimensional collections (grid, treegrid, table) use `orientation: 'none'` with all cells as one flat item
 * list: the controller owns the tab stop and the component keeps its own row/column arithmetic and calls `focus()`.
 */
export class RovingController implements Controller {
	private active: HTMLElement | null = null;

	private readonly listener: EventListenerController<HTMLElement, 'keydown' | 'focusin'>;
	private readonly typeahead: { state: Typeahead; getLabel: (item: HTMLElement) => string } | null;

	constructor(private readonly config: RovingControllerConfig) {
		this.typeahead = config.typeahead
			? { state: createTypeahead(config.typeahead), getLabel: config.typeahead.getLabel }
			: null;
		this.listener = new EventListenerController<HTMLElement, 'keydown' | 'focusin'>({
			getTarget: config.getTarget,
			type: ['keydown', 'focusin'],
			listener: (event) => {
				if (event instanceof KeyboardEvent) {
					this.onKeydown(event);
				} else {
					this.onFocusIn(event);
				}
			},
		});
	}

	attach(): void {
		this.listener.attach();
	}

	destroy(): void {
		this.listener.destroy();
		this.active = null;
	}

	/** The item that holds the tab stop, or `null` before the first `sync()`, `setActive()` or focus. */
	getActive(): HTMLElement | null {
		return this.active;
	}

	/**
	 * Re-reads the items and applies tabindex: `preferred` when it is an item, else the item that was active, else
	 * the first one.
	 *
	 * @returns The active item, or `null` when there are no items.
	 */
	sync(preferred?: HTMLElement | null): HTMLElement | null {
		const items = this.config.getItems();
		const next = this.pick(items, preferred);
		this.apply(items, next);
		return next;
	}

	/** Moves the tab stop to `item` without moving focus. An element that is not an item is ignored. */
	setActive(item: HTMLElement): void {
		if (this.config.getItems().includes(item)) {
			this.sync(item);
		}
	}

	/** Moves the tab stop to `item` and focuses it. An element that is not an item is ignored. */
	focus(item: HTMLElement): void {
		const items = this.config.getItems();
		if (!items.includes(item)) {
			return;
		}
		this.apply(items, item);
		item.focus();
	}

	/**
	 * Moves focus from `current` as `key` says, with the configured orientation and wrap.
	 *
	 * @remarks For a key the component decides to route itself, such as Left/Right on an open menu that switches the
	 * menubar's top-level item. Returns `{ handled: false }` for `orientation: 'none'`. A handled result makes its
	 * item the tab stop and focuses it, also when `resolveNext` is overridden.
	 */
	navigate(current: HTMLElement | null, key: string): RovingNavResult {
		const { orientation = 'horizontal', wrap = true } = this.config;
		if (orientation === 'none') {
			return { handled: false };
		}
		const result = this.resolveNext(this.config.getItems(), current, key, orientation, wrap);
		if (result.handled) {
			this.focus(result.item);
		}
		return result;
	}

	/**
	 * Decides where a key moves focus. Runs from `navigate` for every key press on an item and for the keys a component routes itself, unless the orientation is `none`.
	 *
	 * @remarks Override to change the keys or the order, such as skipping every other item or adding PageUp and PageDown. Return `{ handled: false }` to leave the key alone. `orientation` and `wrap` are the configured ones, and `key` is the key as pressed. The default is `navigateRovingTabindex`, with Left and Right swapped for a horizontal collection whose target (or, without one, `current`) lays out right to left.
	 */
	protected resolveNext(
		items: HTMLElement[],
		current: HTMLElement | null,
		key: string,
		orientation: RovingOrientation,
		wrap: boolean,
	): RovingNavResult {
		const directionSource = this.config.getTarget() ?? current;
		const logicalKey =
			orientation === 'horizontal' && directionSource ? logicalArrowKey(key, directionSource) : key;
		return navigateRovingTabindex({ items, current, key: logicalKey, orientation, wrap });
	}

	private pick(items: HTMLElement[], preferred?: HTMLElement | null): HTMLElement | null {
		if (preferred && items.includes(preferred)) {
			return preferred;
		}
		if (this.active && items.includes(this.active)) {
			return this.active;
		}
		return items[0] ?? null;
	}

	private apply(items: HTMLElement[], active: HTMLElement | null): void {
		this.active = active;
		for (const item of items) {
			const tabIndex = item === active ? 0 : -1;
			if (item.tabIndex !== tabIndex) {
				item.tabIndex = tabIndex;
			}
		}
	}

	private onKeydown(event: KeyboardEvent): void {
		if (this.config.getEnabled?.() === false) {
			return;
		}
		const items = this.config.getItems();
		if (isRovingKeyIgnored(event, items)) {
			return;
		}
		const current = closestItem(event.target, items, this.config.getTarget());
		const result = this.navigate(current, event.key);
		if (result.handled) {
			event.preventDefault();
			this.config.onMove?.(result.item, event);
			return;
		}
		if (current) {
			this.findByTyping(event, items, current);
		}
	}

	private findByTyping(event: KeyboardEvent, items: HTMLElement[], current: HTMLElement): void {
		const typeahead = this.typeahead;
		if (!typeahead || event.defaultPrevented || !isTypeaheadKey(event) || isTextEntry(event.target)) {
			return;
		}
		const labels = items.map((item) => typeahead.getLabel(item));
		const index = typeahead.state.match(event.key, labels, items.indexOf(current));
		const item = items[index];
		if (!item) {
			return;
		}
		event.preventDefault();
		this.focus(item);
		this.config.onMove?.(item, event);
	}

	private onFocusIn(event: FocusEvent): void {
		if (this.config.getEnabled?.() === false) {
			return;
		}
		const items = this.config.getItems();
		const item = closestItem(event.target, items, this.config.getTarget());
		if (item && item !== this.active) {
			this.apply(items, item);
		}
	}
}

/**
 * Creates a `RovingController` that attaches when `host` connects and is destroyed when it disconnects.
 *
 * @example
 * ```ts
 * // in a RadiantElement subclass
 * private readonly roving = createRovingController(this, {
 *   getItems: () => [...this.querySelectorAll<HTMLElement>('button')],
 *   getTarget: () => this,
 * });
 * // call this.roving.sync() from onConnected and whenever the items change
 * ```
 */
export function createRovingController(host: ControllerHost, config: RovingControllerConfig): RovingController {
	return bindController(host, new RovingController(config));
}
