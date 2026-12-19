import { bindController, type Controller, type ControllerHost } from './controller';
import { PopoverController } from './popover-controller';
import { logicalArrowKey } from './direction';
import { uniqueId } from '@/lib/unique-id';
import { createTypeahead, isTypeaheadKey } from '@/lib/typeahead';

const SUBMENU_DELAY = 200;
const SUBMENU_CLOSE_DELAY = 250;
const SUBMENU_GAP = 6;
const ITEM_SELECTOR = '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]';

/** The root menu and the callbacks a `MenuTreeController` reports activation and closing to. */
export type MenuTreeControllerConfig = {
	/** The element whose descendants hold the menus. */
	getRoot: () => HTMLElement;
	getRootMenu: () => HTMLElement | null;
	onActivate: (item: HTMLElement) => void;
	onCloseRoot: (returnFocus: boolean) => void;
};

type MenuKeyContext = {
	item: HTMLElement;
	items: HTMLElement[];
	menu: HTMLElement;
	submenu: HTMLElement | null;
};

/**
 * Coordinates nested menu branches shared by menu-button and menubar hosts.
 *
 * @remarks Menus remain in light DOM so their ARIA relationship is represented
 * by an immediate menuitem/menu sibling pair. Submenu popovers therefore stay
 * unportaled while this coordinator manages their independent positions.
 *
 * `attach()` starts no listener: submenu popovers and timers exist only while a branch is open, and the owner
 * routes events to the `handle*` methods. A submenu opens only while attached, so an event the owner routes late,
 * after `destroy()`, opens nothing. Items are `role="menuitem"`, `menuitemcheckbox` and `menuitemradio`; only a
 * `menuitem` can own a submenu. A submenu opens at the inline end of its item (`inline-end-start`): the arrow toward
 * it opens it and the opposite arrow closes it, so ArrowLeft opens and ArrowRight closes in a right-to-left menu
 * (`logicalArrowKey`). Key presses with Alt, Ctrl or Meta held are left to the browser. A typed character
 * moves focus to the next enabled item of the same menu whose text starts with it, and characters typed quickly
 * match a prefix (`createTypeahead`); any other handled key starts a new query, so a submenu does not continue
 * the parent menu's. `destroy()` closes every open branch and releases its popover and timers.
 */
export class MenuTreeController implements Controller {
	private readonly config: MenuTreeControllerConfig;
	private readonly popovers = new Map<HTMLElement, PopoverController>();
	private readonly openMenus = new Set<HTMLElement>();
	private readonly openTimers = new Map<HTMLElement, ReturnType<typeof setTimeout>>();
	private readonly closeTimers = new Map<HTMLElement, ReturnType<typeof setTimeout>>();
	private readonly typeahead = createTypeahead();
	private attached = false;

	constructor(config: MenuTreeControllerConfig) {
		this.config = config;
	}

	attach(): void {
		this.attached = true;
	}

	sync(): void {
		for (const menu of this.getMenus()) {
			for (const item of this.getDirectItems(menu)) {
				const submenu = this.getSubmenu(item);
				if (!submenu) continue;
				item.setAttribute('aria-haspopup', 'menu');
				if (!item.hasAttribute('aria-expanded')) item.setAttribute('aria-expanded', 'false');
				if (!submenu.id) submenu.id = uniqueId('rui-submenu');
				item.setAttribute('aria-controls', submenu.id);
				submenu.hidden = item.getAttribute('aria-expanded') !== 'true';
			}
		}
	}

	handlePointerOver(event: PointerEvent): void {
		const item = this.getDirectItem(event.target);
		if (!item || this.isDisabled(item)) return;

		this.cancelCloseFor(item);
		this.cancelAncestorCloseTimers(item);
		const submenu = this.getSubmenu(item);
		if (!submenu || item.getAttribute('aria-expanded') === 'true') return;

		this.closeSiblingBranches(item);
		this.cancelOpenFor(item);
		const timer = setTimeout(() => {
			this.openTimers.delete(item);
			this.openSubmenu(item, false);
		}, SUBMENU_DELAY);
		this.openTimers.set(item, timer);
	}

	handlePointerOut(event: PointerEvent): void {
		const item = this.getDirectItem(event.target);
		if (!item) return;

		const related = event.relatedTarget as Node | null;
		const submenu = this.getSubmenu(item);
		if (submenu && related && submenu.contains(related)) return;
		if (related && item.contains(related)) return;

		this.cancelOpenFor(item);
		if (item.getAttribute('aria-expanded') !== 'true') return;
		this.scheduleClose(item);
	}

	handleFocusOut(event: FocusEvent): void {
		const item = this.getDirectItem(event.target);
		if (!item || item.getAttribute('aria-expanded') !== 'true') return;
		const submenu = this.getSubmenu(item);
		const related = event.relatedTarget as Node | null;
		if (submenu && related && submenu.contains(related)) return;
		this.closeSubmenu(item, false);
	}

	handleKeydown(event: KeyboardEvent): boolean {
		const item = this.getDirectItem(event.target);
		const menu = item?.closest<HTMLElement>('[role="menu"]');
		if (!item || !menu) return false;
		if (event.altKey || event.ctrlKey || event.metaKey) return false;
		const handler = this.keyHandlers[logicalArrowKey(event.key, menu)];
		const items = this.getFocusableItems(menu);
		if (!handler) return this.findByTyping(event, item, items);
		this.typeahead.reset();
		const handled = handler.call(this, {
			item,
			items,
			menu,
			submenu: this.getSubmenu(item),
		});
		if (handled && event.key !== 'Tab') event.preventDefault();
		return handled;
	}

	private findByTyping(event: KeyboardEvent, item: HTMLElement, items: HTMLElement[]): boolean {
		if (!isTypeaheadKey(event)) return false;
		const labels = items.map((candidate) => candidate.textContent ?? '');
		const match = items[this.typeahead.match(event.key, labels, items.indexOf(item))];
		if (!match) return false;
		event.preventDefault();
		match.focus();
		return true;
	}

	private readonly keyHandlers: Record<string, (context: MenuKeyContext) => boolean> = {
		ArrowDown: this.focusNextItem,
		ArrowUp: this.focusPreviousItem,
		Home: this.focusFirstItem,
		End: this.focusLastItem,
		ArrowRight: this.openNestedMenu,
		ArrowLeft: this.closeNestedMenu,
		Enter: this.activateOrOpenItem,
		' ': this.activateOrOpenItem,
		Escape: this.closeRootMenu,
		Tab: this.closeMenuForTab,
	};

	private focusNextItem(context: MenuKeyContext): boolean {
		return this.focusRelativeItem(context, 1);
	}

	private focusPreviousItem(context: MenuKeyContext): boolean {
		return this.focusRelativeItem(context, -1);
	}

	private focusRelativeItem(context: MenuKeyContext, direction: 1 | -1): boolean {
		const index = context.items.indexOf(context.item);
		if (index < 0 || !context.items.length) return false;
		context.items[(index + direction + context.items.length) % context.items.length]?.focus();
		return true;
	}

	private focusFirstItem(context: MenuKeyContext): boolean {
		context.items[0]?.focus();
		return true;
	}

	private focusLastItem(context: MenuKeyContext): boolean {
		context.items.at(-1)?.focus();
		return true;
	}

	private openNestedMenu(context: MenuKeyContext): boolean {
		if (!context.submenu) return false;
		this.openSubmenu(context.item, true);
		return true;
	}

	private closeNestedMenu(context: MenuKeyContext): boolean {
		if (this.getRootMenu() === context.menu) return false;
		const trigger = this.getTriggerForMenu(context.menu);
		if (trigger) this.closeSubmenu(trigger, true);
		return true;
	}

	private activateOrOpenItem(context: MenuKeyContext): boolean {
		if (context.submenu) this.openSubmenu(context.item, true);
		else this.config.onActivate(context.item);
		return true;
	}

	/**
	 * @remarks
	 * Escape stays in the tree's key map: it runs only for keys pressed on a menu item, which is the menu's own
	 * keyboard contract, not a document-wide dismissal. In a submenu it closes only that submenu and focuses its
	 * parent item; in the root menu it closes the root and returns focus to the root trigger.
	 */
	private closeRootMenu(context: MenuKeyContext): boolean {
		if (this.getRootMenu() !== context.menu) return this.closeNestedMenu(context);
		this.config.onCloseRoot(true);
		return true;
	}

	private closeMenuForTab(): boolean {
		this.config.onCloseRoot(false);
		return true;
	}

	/**
	 * @remarks
	 * Call it while `event` is dispatching: it finds the item on the event's path, which is empty afterwards. A branch
	 * trigger that a listener on it took out of its menu has left its submenu behind, so it opens nothing and chooses
	 * nothing.
	 */
	handleClick(event: Event): boolean {
		const item = this.getClickedItem(event);
		if (!item || this.isDisabled(item)) return false;
		const leftItsMenu = () =>
			item.closest('[role="menu"]') !==
			event.composedPath().find((node) => node instanceof Element && node.matches('[role="menu"]'));
		if (this.getSubmenu(item) || (item.getAttribute('aria-haspopup') === 'menu' && leftItsMenu())) {
			event.preventDefault();
			this.closeSiblingBranches(item);
			this.openSubmenu(item, false);
			return true;
		}
		this.config.onActivate(item);
		return true;
	}

	closeAll(): void {
		for (const menu of Array.from(this.openMenus)) {
			const trigger = this.getTriggerForMenu(menu);
			if (trigger) this.closeSubmenu(trigger, false);
		}
		this.clearTimers();
	}

	getFocusableItems(menu: HTMLElement): HTMLElement[] {
		return this.getDirectItems(menu).filter((candidate) => !this.isDisabled(candidate));
	}

	destroy(): void {
		this.attached = false;
		this.closeAll();
		for (const controller of this.popovers.values()) controller.destroy();
		this.popovers.clear();
	}

	private openSubmenu(item: HTMLElement, focusFirst: boolean): void {
		const submenu = this.getSubmenu(item);
		if (!this.attached || !submenu || this.isDisabled(item)) return;

		this.cancelOpenFor(item);
		this.cancelCloseFor(item);
		this.closeSiblingBranches(item);
		item.setAttribute('aria-expanded', 'true');
		submenu.hidden = false;
		this.openMenus.add(submenu);

		let popover = this.popovers.get(submenu);
		if (!popover) {
			popover = new PopoverController({
				getAnchor: () => item,
				getFloating: () => submenu,
				getOpen: () => item.getAttribute('aria-expanded') === 'true',
				getPlacement: () => 'inline-end-start',
				gap: SUBMENU_GAP,
				portal: false,
			});
			popover.attach();
			this.popovers.set(submenu, popover);
		}
		popover.updateConfig({ getAnchor: () => item, getOpen: () => item.getAttribute('aria-expanded') === 'true' });
		popover.sync();

		if (focusFirst) {
			this.getFocusableItems(submenu)[0]?.focus();
		}
	}

	private closeSubmenu(item: HTMLElement, returnFocus: boolean): void {
		const submenu = this.getSubmenu(item);
		if (!submenu) return;
		for (const child of this.getDirectItems(submenu)) this.closeSubmenu(child, false);
		this.cancelOpenFor(item);
		this.cancelCloseFor(item);
		item.setAttribute('aria-expanded', 'false');
		submenu.hidden = true;
		this.openMenus.delete(submenu);
		this.popovers.get(submenu)?.teardown();
		if (returnFocus) item.focus();
	}

	private closeSiblingBranches(item: HTMLElement): void {
		const menu = item.closest<HTMLElement>('[role="menu"]');
		if (!menu) return;
		for (const sibling of this.getDirectItems(menu)) {
			if (sibling !== item && sibling.getAttribute('aria-expanded') === 'true') this.closeSubmenu(sibling, false);
		}
	}

	private scheduleClose(item: HTMLElement): void {
		this.cancelCloseFor(item);
		const timer = setTimeout(() => {
			this.closeTimers.delete(item);
			this.closeSubmenu(item, false);
		}, SUBMENU_CLOSE_DELAY);
		this.closeTimers.set(item, timer);
	}

	private getMenus(): HTMLElement[] {
		return Array.from(this.config.getRoot().querySelectorAll<HTMLElement>('[role="menu"]'));
	}

	private getRootMenu(): HTMLElement | null {
		return this.config.getRootMenu();
	}

	private getDirectItems(menu: HTMLElement): HTMLElement[] {
		return Array.from(menu.querySelectorAll<HTMLElement>(ITEM_SELECTOR)).filter(
			(item) => item.closest('[role="menu"]') === menu,
		);
	}

	private getDirectItem(target: EventTarget | null): HTMLElement | null {
		if (!(target instanceof HTMLElement)) return null;
		const item = target.closest<HTMLElement>(ITEM_SELECTOR);
		return item && item.closest('[role="menu"]') && this.config.getRoot().contains(item) ? item : null;
	}

	/**
	 * The menu item `event` happened on, read from the path it was dispatched on: a listener on the item, such as an
	 * app's `on:click`, may already have removed it from its menu.
	 */
	private getClickedItem(event: Event): HTMLElement | null {
		const path = event.composedPath().filter((node): node is HTMLElement => node instanceof HTMLElement);
		const index = path.findIndex((node) => node.matches(ITEM_SELECTOR));
		const within = path.slice(index + 1, path.indexOf(this.config.getRoot()) + 1);
		return index !== -1 && within.some((node) => node.matches('[role="menu"]')) ? path[index]! : null;
	}

	private getSubmenu(item: HTMLElement): HTMLElement | null {
		if (item.getAttribute('role') !== 'menuitem') return null;
		const next = item.nextElementSibling;
		return next instanceof HTMLElement && next.getAttribute('role') === 'menu' ? next : null;
	}

	private getTriggerForMenu(menu: HTMLElement): HTMLElement | null {
		const previous = menu.previousElementSibling;
		return previous instanceof HTMLElement && previous.getAttribute('role') === 'menuitem' ? previous : null;
	}

	private isDisabled(item: HTMLElement): boolean {
		return item.getAttribute('aria-disabled') === 'true' || (item instanceof HTMLButtonElement && item.disabled);
	}

	private cancelOpenFor(item: HTMLElement): void {
		const timer = this.openTimers.get(item);
		if (timer) clearTimeout(timer);
		this.openTimers.delete(item);
	}

	private cancelCloseFor(item: HTMLElement): void {
		const timer = this.closeTimers.get(item);
		if (timer) clearTimeout(timer);
		this.closeTimers.delete(item);
	}

	private cancelAncestorCloseTimers(item: HTMLElement): void {
		let menu = item.closest<HTMLElement>('[role="menu"]');
		while (menu) {
			const trigger = this.getTriggerForMenu(menu);
			if (!trigger) return;
			this.cancelCloseFor(trigger);
			menu = trigger.closest<HTMLElement>('[role="menu"]');
		}
	}

	private clearTimers(): void {
		for (const timer of this.openTimers.values()) clearTimeout(timer);
		for (const timer of this.closeTimers.values()) clearTimeout(timer);
		this.openTimers.clear();
		this.closeTimers.clear();
	}
}

/**
 * Creates a `MenuTreeController` that attaches when `host` connects and is destroyed when it disconnects.
 *
 * @example
 * ```ts
 * // in a RadiantElement subclass
 * private readonly tree = createMenuTreeController(this, {
 *   getRoot: () => this,
 *   getRootMenu: () => this.querySelector<HTMLElement>('[role="menu"]'),
 *   onActivate: (item) => this.choose(item),
 *   onCloseRoot: (returnFocus) => this.close(returnFocus),
 * });
 * ```
 */
export function createMenuTreeController(host: ControllerHost, config: MenuTreeControllerConfig): MenuTreeController {
	return bindController(host, new MenuTreeController(config));
}
