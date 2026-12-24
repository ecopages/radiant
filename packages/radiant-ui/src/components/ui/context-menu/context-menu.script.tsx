import type { JSX_PROPS } from '@ecopages/jsx';
import {
	RadiantElement,
	bindTo,
	bound,
	customElement,
	event,
	onEvent,
	onUpdated,
	prop,
	ref,
	state,
} from '@ecopages/radiant';
import type { EventEmitter } from '@ecopages/radiant/tools/event-emitter';
import type { FloatingPoint } from '../../../controllers/floating-position';
import { createHoldController } from '../../../controllers/hold-controller';
import { createMenuTreeController } from '../../../controllers/menu-tree-controller';
import { createPopoverController } from '../../../controllers/popover-controller';

export type RuiContextMenuProps = {
	/** Leaves the browser's own menu in place. Default: `false`. */
	disabled?: boolean;
};

export type RuiContextMenuSelectDetail = {
	value: string;
	/** What was pressed to open the menu, such as the row of a table. */
	target: Element;
};

const POINTER_GAP = 2;

/**
 * `<rui-context-menu>` — a menu of actions for what is under the pointer.
 *
 * The custom element is a behavior host: it does not render the composed tree.
 * Import the script and place light-DOM children that match the contract below,
 * or use the `RuiContextMenu*` view helpers which stamp the same targets.
 *
 * It opens in place of the browser's menu on a secondary click, on a touch held for half a second, and on the context
 * menu key or Shift+F10 beside the focused element. The keyboard model inside is that of `rui-menu-button`.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-ref="region"]` — the area the menu belongs to.
 * - `[data-ref="menu"]` — popup surface (`role="menu"`), beside the region and not inside it. Host toggles `hidden` and
 *   sets `tabindex="-1"`.
 *
 * Per menu item:
 * - `[role="menuitem"]` — action or branch. Host reads `data-value` or text on activate.
 * - `data-value` — optional identity emitted in `rui-change`.
 *
 * Optional:
 * - `[data-ref="submenu-menu"]` — nested flyout (`role="menu"`) right after its branch item.
 *
 * Nested hosts: a `rui-context-menu` inside the region opens its own menu, and the outer one stays closed.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/menubar/
 * @element rui-context-menu
 * @attr {boolean} disabled - Leaves the browser's own menu in place. Default: `false`.
 * @fires rui-change - Emitted when a menu item is activated; `detail.value` is the item's `data-value` or text and
 * `detail.target` what was pressed to open the menu.
 * @fires rui-close - Emitted when the menu closes.
 *
 * @remarks
 * Focus moves to the first item on open and returns on close to where it was. A keyboard opens the menu only from
 * something focusable, so give the region `tabindex="0"` when nothing in it takes focus.
 *
 * `close()` closes the menu.
 *
 * @cssprop --rui-menu-item-hover - Hover / expanded item fill. Default: `--surface-container-low`.
 */
@customElement('rui-context-menu')
export class RuiContextMenu extends RadiantElement {
	declare readonly [JSX_PROPS]?: RuiContextMenuProps;

	@prop({ type: Boolean, reflect: true, defaultValue: false }) disabled: boolean;

	@state
	@bindTo({ ref: 'menu', bool: 'hidden', invert: true })
	open = false;

	@ref('region') regionTarget: HTMLElement | null;
	@ref('menu') menuTarget: HTMLElement | null;

	@event({ name: 'rui-change', bubbles: true, composed: true })
	changeEvent: EventEmitter<RuiContextMenuSelectDetail>;

	@event({ name: 'rui-close', bubbles: true, composed: true })
	closeEvent: EventEmitter<void>;

	private point: FloatingPoint | null = null;
	private returnFocusTo: HTMLElement | null = null;

	private readonly menuTree = createMenuTreeController(this, {
		getRoot: () => this,
		getRootMenu: () => this.menuTarget,
		onActivate: (item) => this.activateItem(item),
		onCloseRoot: (returnFocus) => this.close({ returnFocus }),
	});
	private readonly surface = createPopoverController(this, {
		getAnchor: () => this.point,
		getFloating: () => this.menuTarget,
		getOpen: () => this.open,
		getPlacement: () => 'inline-end-start',
		gap: POINTER_GAP,
		portal: false,
		onDismiss: () => this.close({ returnFocus: false }),
		dismissOn: ['pointer', 'focus'],
	});

	constructor() {
		super();
		createHoldController(this, {
			getTarget: () => this,
			getHandle: (target) => (target && this.isInRegion(target) ? this.regionTarget : null),
			canStart: (event) => event.pointerType === 'touch' && !this.disabled && !event.defaultPrevented,
			onHold: (event) => this.openAt(event.target as HTMLElement, event.clientX, event.clientY),
		});
	}

	protected override onConnected(): void {
		if (this.menuTarget) this.menuTarget.tabIndex = -1;
		this.syncOpenState();
	}

	/** Closes the menu, and by default returns focus to where it was before the menu opened. */
	close({ returnFocus = true }: { returnFocus?: boolean } = {}): void {
		if (!this.open) return;
		this.open = false;
		if (returnFocus) this.returnFocusTo?.focus({ preventScroll: true });
		this.returnFocusTo = null;
		this.closeEvent.emit();
	}

	@bound
	@onUpdated('open')
	syncOpenState(): void {
		this.menuTree.sync();
		if (!this.open) this.menuTree.closeAll();
		this.surface.sync();
	}

	@onEvent({ host: true, type: 'contextmenu' })
	onContextMenu(event: PointerEvent): void {
		const target = event.target as HTMLElement;
		if (this.menuTarget?.contains(target)) {
			event.preventDefault();
			return;
		}
		if (this.disabled || event.defaultPrevented || !this.isInRegion(target)) return;
		event.preventDefault();
		this.openAt(target, event.clientX, event.clientY);
	}

	/**
	 * @remarks macOS sends no `contextmenu` event for either key, so both are handled here. Elsewhere the browser's own
	 * event may follow; its target is then the open menu, which only suppresses it.
	 */
	@onEvent({ ref: 'region', type: 'keydown' })
	onRegionKeydown(event: KeyboardEvent): void {
		const asksForMenu = event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey);
		if (!asksForMenu || this.disabled || event.defaultPrevented) return;
		event.preventDefault();
		const target = event.target as HTMLElement;
		const { left, bottom } = target.getBoundingClientRect();
		this.openAt(target, left, bottom);
	}

	@onEvent({ ref: 'menu', type: 'keydown' })
	onMenuKeydown(event: KeyboardEvent): void {
		this.menuTree.handleKeydown(event);
	}

	@onEvent({ ref: 'menu', type: 'pointerover' })
	onMenuPointerOver(event: PointerEvent): void {
		this.menuTree.handlePointerOver(event);
	}

	@onEvent({ ref: 'menu', type: 'pointerout' })
	onMenuPointerOut(event: PointerEvent): void {
		this.menuTree.handlePointerOut(event);
	}

	@onEvent({ ref: 'menu', type: 'focusout' })
	onMenuFocusOut(event: FocusEvent): void {
		this.menuTree.handleFocusOut(event);
	}

	@onEvent({ selector: '[role="menuitem"]', type: 'click' })
	onItemClick(event: Event): void {
		this.menuTree.handleClick(event);
	}

	private isInRegion(target: Element): boolean {
		return this.regionTarget?.contains(target) === true;
	}

	private openAt(target: HTMLElement, clientX: number, clientY: number): void {
		const menu = this.menuTarget;
		if (!menu) return;
		const { left, top } = target.getBoundingClientRect();
		this.point = { element: target, x: clientX - left, y: clientY - top };
		if (!this.open) {
			const focused = document.activeElement;
			this.returnFocusTo = focused instanceof HTMLElement && focused !== document.body ? focused : null;
		}
		this.menuTree.closeAll();
		this.open = true;
		this.syncOpenState();
		this.menuTree.getFocusableItems(menu)[0]?.focus({ preventScroll: true });
	}

	private activateItem(item: HTMLElement): void {
		const value = item.getAttribute('data-value') || item.textContent?.trim() || '';
		this.changeEvent.emit({ value, target: this.point!.element });
		this.close();
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-context-menu': RuiContextMenu;
	}
}
