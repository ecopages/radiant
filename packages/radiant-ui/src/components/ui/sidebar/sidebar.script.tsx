import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, bindTo, customElement, event, onEvent, onUpdated, prop, state, ref } from '@ecopages/radiant';
import type { EventEmitter } from '@ecopages/radiant/tools/event-emitter';
import { isServer } from '@ecopages/radiant/is-server';
import { parseCommaSeparated } from '@/lib/comma-separated';
import { SIDEBAR_MOBILE_BREAKPOINT_PX } from '@/lib/viewport/breakpoints';
import { createEventListenerController } from '../../../controllers/event-listener-controller';
import { ModalController } from '../../../controllers/modal-controller';
import { createPointerDragController } from '../../../controllers/pointer-drag-controller';
import { emitDragEnd, emitDragStart } from '@/lib/drag-events';
import { isRtl, logicalArrowKey } from '../../../controllers/direction';

export type RuiSidebarVariant = 'sidebar' | 'inset';
export type RuiSidebarSide = 'left' | 'right';
export type RuiSidebarCollapsible = 'off' | 'icon' | 'full';
export type RuiSidebarState = 'expanded' | 'collapsed';
export type RuiSidebarMatchMode = 'pathname' | 'prefix';

export type RuiSidebarProps = {
	/** Visual treatment. `sidebar` is the default bordered pane; `inset` floats inside a card. Default: `sidebar`. */
	variant?: RuiSidebarVariant;
	/** Which edge the sidebar sits on. Default: `left`. */
	side?: RuiSidebarSide;
	/** Collapse behavior. `off` keeps the pane open; `icon` collapses to an icon rail; `full` collapses fully. Default: `off`. */
	collapsible?: RuiSidebarCollapsible;
	/** Initial open state when uncontrolled. Default: `true`. */
	defaultOpen?: boolean;
	/**
	 * Open state below `mobileBreakpoint` when uncontrolled. Applied on connect
	 * and when the viewport crosses into mobile. Ignored when `open` is set.
	 * Default: `false`.
	 */
	mobileDefaultOpen?: boolean;
	/**
	 * Controlled open state. Viewport crossings do not override this; listen to
	 * `rui-sidebar-mobile-change` if the parent needs to react.
	 */
	open?: boolean;
	/** Initial width in pixels when uncontrolled. Default: `256`. */
	defaultWidth?: number;
	/** Controlled width in pixels. */
	width?: number;
	/** Minimum width in pixels when resizing. Default: `200`. */
	minWidth?: number;
	/** Maximum width in pixels when resizing. Default: `480`. */
	maxWidth?: number;
	/** Show a drag/keyboard resize handle on desktop. Default: `false`. */
	resizable?: boolean;
	/** Hide on viewports below this width. Default: `768`. */
	mobileBreakpoint?: number;
	/**
	 * Shows the open mobile drawer in the browser's top layer, so no ancestor confines or clips it. Read when it opens.
	 * Popups that other libraries add to `document.body` are then painted behind it. Default: `false`.
	 */
	topLayer?: boolean;
	/** Accessible name of the `complementary` landmark (the host), also used by the resize handle label. Default: `Sidebar`. */
	label?: string;
	/**
	 * When `true`, syncs `rui-sidebar__menu-button--active` and `aria-current="page"`
	 * on descendant menu links whose URL matches the current location.
	 */
	matchActive?: boolean;
	/** How link URLs are compared to `location.pathname`. Default: `pathname`. */
	matchMode?: RuiSidebarMatchMode;
	/** Scroll the active link into view on first connect. */
	scrollActiveOnMount?: boolean;
	/**
	 * Comma-separated document event names that re-sync after SPA navigation,
	 * e.g. `eco:page-load,eco:after-swap`.
	 */
	navigationEvents?: string;
};

export type RuiSidebarToggleDetail = { open: boolean; state: RuiSidebarState };
export type RuiSidebarResizeDetail = { width: number };

export type { RuiDragEndDetail, RuiDragStartDetail } from '@/lib/drag-events';

const DEFAULT_WIDTH = 256;
const ICON_WIDTH = 48;
const DEFAULT_MIN_WIDTH = 200;
const DEFAULT_MAX_WIDTH = 480;
const KEYBOARD_SHORTCUT = 'b';
const KEYBOARD_STEP = 8;
const KEYBOARD_STEP_LARGE = 32;
const MENU_LINK_SELECTOR = '[data-ref="menu-button"]';

function isModifierPressed(event: KeyboardEvent): boolean {
	return event.metaKey || event.ctrlKey;
}

function isMediaQuerySupported(): boolean {
	return typeof window !== 'undefined' && typeof window.matchMedia === 'function';
}

function isHorizontalSide(side: RuiSidebarSide): boolean {
	return side === 'left' || side === 'right';
}

/**
 * `<rui-sidebar>` — a resizable, collapsible side panel.
 *
 * The custom element is a behavior host: it does not render pane content.
 * Import the script and place light-DOM children that match the contract below,
 * or use the `RuiSidebar*` view helpers which stamp the same targets.
 *
 * When `collapsible="off"` (the default), the pane stays open and exposes
 * a draggable resize handle. When `collapsible="icon"`, the pane collapses
 * to a narrow rail. When `collapsible="full"`, the pane is hidden until
 * toggled, and shown as an overlay drawer below the mobile breakpoint.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-ref="root"]` — inner shell. Host mirrors `data-state`, `data-collapsible`,
 *   `data-variant`, `data-side`, and `data-mobile` on the shell and the host. While the mobile drawer is open it is a
 *   modal dialog: host sets `role="dialog"`, `aria-modal`, `aria-label` and `tabindex`, and removes them on close.
 *   In the top layer (`topLayer`) it also has `popover`, until its exit has played.
 * - `[data-ref="pane"]` — pane container (no role; the landmark is the host). Host sets `inert`
 *   and `data-side` / `data-variant`.
 *
 * Optional:
 * - `[data-ref="scrim"]` — mobile overlay dismiss control. CSS fades it with `data-state`; it is out of the
 *   tab order and the accessibility tree once the drawer has finished closing.
 * - `[data-ref="handle"]` — resize handle (`role="separator"`). Host toggles `hidden`
 *   and sets `aria-orientation`, `aria-valuenow` / `min` / `max`, and `aria-label`.
 * - `[data-ref="menu-button"]` — menu links. When `matchActive` is set, host
 *   toggles `rui-sidebar__menu-button--active` and `aria-current="page"`.
 *
 * Host-owned on `<rui-sidebar>`: `role="complementary"` (kept when authored, and in server output),
 * `aria-label`, `data-state`,
 * `data-collapsible`, `data-variant`, `data-side`, `data-mobile`, `data-pane-width`.
 *
 * Do not set `inert` on the pane or `aria-expanded` on the handle — the host owns those.
 *
 * Nested hosts: none. `rui-sidebar-trigger` controls this host via `toggle()`.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/
 * @element rui-sidebar
 * @fires rui-sidebar-toggle - Emitted on every open/closed transition; `detail` is `{ open, state }`.
 * @fires rui-sidebar-resize - Emitted on every width change; `detail` is `{ width }`.
 * @fires rui-drag-start - Emitted when a press on the resize handle starts a pointer drag, before the first move
 *   applies. A bubbling, composed `CustomEvent`; `detail` is `{ pointerId, value }` with the pane width in pixels
 *   before the drag, the unit `rui-sidebar-resize` reports (`RuiDragStartDetail<number>`). A press is refused, and
 *   nothing fires, unless `collapsible` is `off`. Keyboard resizes fire no drag event.
 * @fires rui-drag-end - Emitted once per pointer drag from the drag controller. A bubbling, composed `CustomEvent`;
 *   `detail` is `{ pointerId, reason, before, value }` (`RuiDragEndDetail<number>`), where `reason` is `release`,
 *   `cancel` or `destroy` (the host disconnected mid-drag), `before` is the width at `rui-drag-start` and `value` the
 *   width as the drag ends. A `cancel` keeps the dragged width.
 * @fires rui-sidebar-mobile-change - Emitted when the host flips between mobile drawer and inline mode; `detail` is `{ mobile: boolean }`.
 *
 * @remarks
 * Public methods: `toggle()`, `syncActiveLinks()`. BEM classes live on the view helpers.
 */
@customElement('rui-sidebar', { hostAttributes: { role: 'complementary' } })
export class RuiSidebar extends RadiantElement {
	declare readonly [JSX_PROPS]?: RuiSidebarProps;

	@prop({ type: String, reflect: true, defaultValue: 'sidebar' })
	@bindTo([{ attr: 'data-variant' }, { ref: 'root', attr: 'data-variant' }, { ref: 'pane', attr: 'data-variant' }])
	variant: RuiSidebarVariant;
	@prop({ type: String, reflect: true, defaultValue: 'left' })
	@bindTo([{ attr: 'data-side' }, { ref: 'root', attr: 'data-side' }, { ref: 'pane', attr: 'data-side' }])
	side: RuiSidebarSide;
	@prop({ type: String, reflect: true, defaultValue: 'off' })
	@bindTo([{ attr: 'data-collapsible' }, { ref: 'root', attr: 'data-collapsible' }])
	collapsible: RuiSidebarCollapsible;
	@prop({ type: Number, defaultValue: DEFAULT_WIDTH }) defaultWidth: number;
	@prop({ type: Number, reflect: true, attribute: 'width' }) width: number | undefined;
	@prop({ type: Number, defaultValue: DEFAULT_MIN_WIDTH }) minWidth: number;
	@prop({ type: Number, defaultValue: DEFAULT_MAX_WIDTH }) maxWidth: number;
	@prop({ type: Boolean, defaultValue: false }) resizable: boolean;
	@prop({ type: Boolean, defaultValue: true }) defaultOpen: boolean;
	@prop({ type: Boolean, defaultValue: false }) mobileDefaultOpen: boolean;
	@prop({ type: Boolean, attribute: 'open' }) open: boolean | undefined;
	@prop({ type: Number, defaultValue: SIDEBAR_MOBILE_BREAKPOINT_PX }) mobileBreakpoint: number;
	@prop({ type: Boolean, reflect: true, attribute: 'top-layer', defaultValue: false }) topLayer: boolean;
	@prop({ type: String, defaultValue: 'Sidebar' })
	@bindTo({ attr: 'aria-label' })
	label: string;
	@prop({ type: Boolean, reflect: true, attribute: 'match-active' }) matchActive = false;
	@prop({ type: String, defaultValue: 'pathname' }) matchMode: RuiSidebarMatchMode;
	@prop({ type: Boolean, attribute: 'scroll-active-on-mount' }) scrollActiveOnMount = false;
	@prop({ type: String, attribute: 'navigation-events', defaultValue: '' }) navigationEvents = '';

	@ref('root') rootTarget: HTMLElement | null;
	@ref('pane') paneTarget: HTMLElement | null;
	@ref('handle') handleTarget: HTMLElement | null;
	@ref('scrim') scrimTarget: HTMLButtonElement | null;

	@event({ name: 'rui-sidebar-toggle', bubbles: true, composed: true })
	toggleEvent: EventEmitter<RuiSidebarToggleDetail>;

	@event({ name: 'rui-sidebar-resize', bubbles: true, composed: true })
	resizeEvent: EventEmitter<RuiSidebarResizeDetail>;

	@event({ name: 'rui-sidebar-mobile-change', bubbles: true, composed: true })
	mobileChangeEvent: EventEmitter<{ mobile: boolean }>;

	@state
	@bindTo([{ attr: 'data-mobile' }, { ref: 'root', attr: 'data-mobile' }])
	isMobile = false;
	private mediaQuery: MediaQueryList | null = null;
	private readonly mediaListener = createEventListenerController(this, {
		getTarget: () => this.mediaQuery,
		type: 'change',
		listener: (event) => this.setMobile(event.matches),
	});

	private dragStartSize = 0;

	/**
	 * Holds the page while the mobile drawer is open.
	 *
	 * @remarks
	 * The shell is the modal surface, not the pane: it holds the scrim, and a popup opened from the pane is mounted
	 * in it, where the pane would clip it. When the viewport grows past the breakpoint the pane stays on the page and
	 * the trigger may be hidden, so focus stays where it is.
	 */
	private readonly modal = new ModalController({
		getSurface: () => this.rootTarget,
		getTopLayer: () => this.topLayer,
		getReturnFocus: () => (this.isMobile ? null : (document.activeElement as HTMLElement | null)),
		onEscape: (event) => {
			event.preventDefault();
			this.setOpen(false);
		},
	});

	constructor() {
		super();
		this.registerCleanupCallback(() => this.modal.destroy());
		createPointerDragController(this, {
			getTarget: (): HTMLElement => this,
			getHandle: () => this.handleTarget,
			canStart: () => this.collapsible === 'off',
			onStart: ({ event, pointerId }) => {
				event.preventDefault();
				this.dragStartSize = this.paneWidth();
				emitDragStart(this, { pointerId, value: this.dragStartSize });
			},
			onMove: ({ dx, dy }) => {
				const travel = isHorizontalSide(this.side) ? dx : dy;
				this.applyWidth(this.dragStartSize + (this.paneOnRightEdge() ? -travel : travel), true);
			},
			onEnd: ({ pointerId, reason }) =>
				emitDragEnd(this, { pointerId, reason, before: this.dragStartSize, value: this.paneWidth() }),
		});
	}

	/**
	 * The event types the document listener is attached with.
	 *
	 * @remarks
	 * `navigationEvents` is a prop, but a listener controller takes its types at construction and reads them again
	 * on `destroy()`. This array is the one it holds: `syncNavigationListeners` replaces its contents only between
	 * a `destroy()` and an `attach()`, so the old types are removed before the new ones are added.
	 */
	private readonly navigationTypes: string[] = [];
	private readonly popstateListener = createEventListenerController(this, {
		getTarget: () => (this.matchActive ? window : null),
		type: 'popstate',
		listener: () => this.syncActiveLinks(false),
	});
	private readonly navigationListener = createEventListenerController(this, {
		getTarget: () => (this.matchActive ? document : null),
		type: this.navigationTypes,
		listener: () => this.syncActiveLinks(false),
	});

	/** @remarks Set by the first update cycle so later cycles never scroll. */
	private didScrollActiveOnMount = false;

	/**
	 * @remarks Captured once before defaults are applied. `setOpen` later assigns
	 * `open`, which must not be mistaken for a controlled binding.
	 */
	private openControlled = false;

	/**
	 * @remarks Viewport policy must not run until connect has snapshotted
	 * `open` and applied defaults. Deferred JSX props can update
	 * `mobileBreakpoint` before that microtask.
	 */
	private mobileReady = false;

	/**
	 * @remarks Skip `syncPresentation` here — it runs in `onConnected` after
	 * viewport and uncontrolled `open` defaults apply. An early sync used
	 * `defaultOpen` while `isMobile` was still false, which flashed the mobile
	 * drawer on docs-style layouts before the connect microtask closed it.
	 */
	override connectedCallback(): void {
		super.connectedCallback();

		this.ensureWidthInitialized();
	}

	protected override onConnected(): void {
		this.ensureWidthInitialized();
		this.syncNavigationListeners();
		this.openControlled = this.open !== undefined;
		this.bindMobileMediaQuery();
		if (!this.openControlled) {
			this.open = this.isMobile ? this.mobileDefaultOpen : this.defaultOpen;
		}

		this.mobileReady = true;
		this.syncPresentation();
		this.syncPaneWidthVar();
		this.resumeMotion();
	}

	private motionFrame = 0;

	/**
	 * Stops drawer transitions for the changes made in the current task.
	 *
	 * @remarks
	 * CSS gates every mobile transition on `[data-motion]` on the shell. Removing it before a
	 * viewport flip or the first sync lets state change without animating, and `resumeMotion`
	 * restores it two frames later: the first frame computes the styles without it, so the
	 * restored attribute cannot turn that change into a transition.
	 */
	private suspendMotion(): void {
		cancelAnimationFrame(this.motionFrame);
		this.rootTarget?.removeAttribute('data-motion');
	}

	private resumeMotion(): void {
		cancelAnimationFrame(this.motionFrame);
		this.motionFrame = requestAnimationFrame(() => {
			this.motionFrame = requestAnimationFrame(() => this.rootTarget?.setAttribute('data-motion', ''));
		});
	}

	/**
	 * @remarks Re-renders that recreate menu links need their active classes
	 * back. The first cycle ends after `onConnected()`, so it covers the
	 * initial sync and `scrollActiveOnMount`.
	 */
	protected override updated(changed: ReadonlySet<string>): void {
		super.updated(changed);
		const shouldScroll = this.scrollActiveOnMount && !this.didScrollActiveOnMount;
		this.syncActiveLinks(shouldScroll);
		if (shouldScroll) {
			this.didScrollActiveOnMount = true;
		}
	}

	override disconnectedCallback(): void {
		this.mobileReady = false;
		cancelAnimationFrame(this.motionFrame);
		super.disconnectedCallback();
	}

	/**
	 * Keep host and inner shell `data-*` in sync. Host attrs drive
	 * `:has(> rui-sidebar[...])`; inner `.rui-sidebar` drives visual styles.
	 */
	private syncPresentation(): void {
		const open = this.isOpen();
		const paneState: RuiSidebarState = open ? 'expanded' : 'collapsed';
		const showHandle = this.resizable && this.collapsible === 'off' && open && !this.isMobile;
		const paneInert = !(open || (!this.isMobile && this.collapsible === 'icon'));
		const paneWidth = this.paneWidth();

		this.setAttribute('data-state', paneState);
		this.setAttribute('data-pane-width', String(paneWidth));

		const root = this.rootTarget;
		if (root) {
			root.dataset.state = paneState;
		}

		const pane = this.paneTarget;
		if (pane) {
			if (paneInert) {
				pane.setAttribute('inert', '');
			} else {
				pane.removeAttribute('inert');
			}
		}

		this.syncHandlePresentation(showHandle, paneWidth);
		this.syncModal(open && this.isMobile);
	}

	/** Makes the shell a modal dialog while the mobile drawer is open, and only then. */
	private syncModal(modal: boolean): void {
		const root = this.rootTarget;
		if (isServer || !this.mobileReady || !root) {
			return;
		}
		if (modal) {
			root.setAttribute('role', 'dialog');
			root.setAttribute('aria-modal', 'true');
			root.setAttribute('aria-label', this.label);
			root.tabIndex = -1;
			this.modal.attach();
			return;
		}
		root.removeAttribute('role');
		root.removeAttribute('aria-modal');
		root.removeAttribute('aria-label');
		root.removeAttribute('tabindex');
		this.modal.destroy();
	}

	private syncHandlePresentation(showHandle: boolean, paneWidth: number): void {
		const handle = this.handleTarget;
		if (!handle) {
			return;
		}

		handle.toggleAttribute('hidden', !showHandle);
		if (!showHandle) {
			return;
		}

		handle.setAttribute('aria-orientation', isHorizontalSide(this.side) ? 'vertical' : 'horizontal');
		handle.setAttribute('aria-valuenow', String(paneWidth));
		handle.setAttribute('aria-valuemin', String(this.minWidth));
		handle.setAttribute('aria-valuemax', String(this.maxWidth));
		handle.setAttribute('aria-label', `${this.label} resize handle`);
	}

	private isOpen(): boolean {
		return this.open !== undefined ? this.open : this.defaultOpen;
	}

	/**
	 * Optional `Number` props initialize to `0` when no attribute/default is set
	 * (`defaultValueForType(Number)`). Treat that unset `0` as “use defaultWidth”.
	 */
	private ensureWidthInitialized(): void {
		if (this.hasAttribute('width')) return;
		if (this.width === undefined || this.width === 0) {
			this.width = this.defaultWidth;
		}
	}

	@onUpdated([
		'open',
		'collapsible',
		'variant',
		'side',
		'width',
		'defaultWidth',
		'defaultOpen',
		'minWidth',
		'maxWidth',
		'isMobile',
		'resizable',
		'label',
	])
	onStateUpdated(): void {
		this.syncPresentation();
		this.syncPaneWidthVar();
	}

	@onUpdated(['mobileBreakpoint'])
	onMobileBreakpointUpdated(): void {
		this.bindMobileMediaQuery();
	}

	@onUpdated(['matchActive', 'matchMode', 'navigationEvents'])
	onMatchSettingsUpdated(): void {
		this.syncNavigationListeners();
	}

	/** Re-applies active classes on descendant menu links from the current URL. */
	syncActiveLinks(scrollActiveIntoView = false): boolean {
		if (!this.matchActive || typeof window === 'undefined' || typeof window.location === 'undefined') {
			return false;
		}

		const currentPath = window.location.pathname;
		let didScrollActiveLink = false;
		for (const link of this.querySelectorAll<HTMLAnchorElement>(MENU_LINK_SELECTOR)) {
			const active = this.isLinkActive(link, currentPath);
			link.classList.toggle('rui-sidebar__menu-button--active', active);
			if (active) {
				link.setAttribute('aria-current', 'page');
				if (scrollActiveIntoView && !didScrollActiveLink) {
					link.scrollIntoView({ block: 'nearest' });
					didScrollActiveLink = true;
				}
			} else {
				link.removeAttribute('aria-current');
			}
		}

		return didScrollActiveLink;
	}

	private isLinkActive(link: HTMLAnchorElement, currentPath: string): boolean {
		const linkPath = link.pathname;
		if (this.matchMode === 'prefix') {
			return currentPath === linkPath || currentPath.startsWith(`${linkPath}/`);
		}
		return linkPath === currentPath;
	}

	/**
	 * @remarks Returns on the server: server rendering runs the `@onUpdated` callbacks that call this, and its
	 * `window` and `document` take no listeners.
	 */
	private syncNavigationListeners(): void {
		if (isServer) {
			return;
		}
		this.popstateListener.attach();
		this.navigationListener.destroy();
		this.navigationTypes.splice(0, this.navigationTypes.length, ...parseCommaSeparated(this.navigationEvents));
		this.navigationListener.attach();
	}

	private bindMobileMediaQuery(): void {
		if (this.mobileBreakpoint <= 0 || !isMediaQuerySupported()) {
			this.mediaQuery = null;
			this.mediaListener.attach();
			this.setMobile(false);
			return;
		}

		this.mediaQuery = window.matchMedia(`(max-width: ${this.mobileBreakpoint - 1}px)`);
		this.mediaListener.attach();
		this.setMobile(this.mediaQuery.matches);
	}

	/**
	 * Flip between mobile drawer and inline layout.
	 *
	 * @remarks
	 * After connect, entering mobile applies `mobileDefaultOpen` so a
	 * desktop-open pane does not become an overlay drawer. Leaving mobile while
	 * closed with `collapsible="off"` reopens — desktop hides reopen triggers for
	 * that mode, so a closed drawer would otherwise stick at width 0. Controlled
	 * `open` is left alone; other collapsible modes keep the consumer's open
	 * state when leaving mobile.
	 */
	private setMobile(next: boolean): void {
		if (next === this.isMobile) return;
		const leavingMobile = this.isMobile && !next;
		const enteringMobile = !this.isMobile && next;
		this.suspendMotion();
		this.isMobile = next;
		const applyPolicy = this.mobileReady && !this.openControlled;
		if (applyPolicy && leavingMobile && this.collapsible === 'off' && !this.isOpen()) {
			this.setOpen(true);
		} else if (applyPolicy && enteringMobile) {
			this.setOpen(this.mobileDefaultOpen);
		} else {
			this.syncPaneWidthVar();
		}
		this.mobileChangeEvent.emit({ mobile: next });
		this.resumeMotion();
	}

	private clampWidth(next: number): number {
		return Math.min(this.maxWidth, Math.max(this.minWidth, next));
	}

	/**
	 * @remarks Mobile is always a full drawer — never leave an icon rail when closed.
	 */
	private paneWidth(): number {
		if (!this.isOpen()) {
			if (this.isMobile) return 0;
			return this.collapsible === 'icon' ? ICON_WIDTH : 0;
		}
		const configured = this.width && this.width > 0 ? this.width : this.defaultWidth;
		return configured;
	}

	/** Drive layout through the CSS variable only — never set inline pane width. */
	private syncPaneWidthVar(width = this.paneWidth()): void {
		const root = this.rootTarget;
		if (root) {
			root.style.setProperty('--rui-sidebar-pane-width', `${width}px`);
		}
		if (this.paneTarget) {
			this.paneTarget.style.removeProperty('width');
			this.paneTarget.style.removeProperty('height');
		}
		this.setAttribute('data-pane-width', String(width));
	}

	private applyWidth(next: number, emit: boolean): void {
		const clamped = this.clampWidth(next);
		this.width = clamped;
		this.syncPaneWidthVar(clamped);
		if (emit) {
			this.resizeEvent.emit({ width: clamped });
		}
	}

	toggle(): void {
		this.setOpen(!this.isOpen());
	}

	setOpen(next: boolean): void {
		const wasOpen = this.isOpen();
		if (next === wasOpen) {
			this.syncPresentation();
			this.syncPaneWidthVar();
			return;
		}
		this.open = next;
		const paneState: RuiSidebarState = next ? 'expanded' : 'collapsed';
		this.syncPresentation();
		this.syncPaneWidthVar();
		this.toggleEvent.emit({ open: next, state: paneState });
	}

	/**
	 * Whether the pane sits on the physical right edge, so a drag to the left widens it.
	 *
	 * @remarks `side` names the inline start (`left`) or end (`right`), which swap in a right-to-left layout.
	 */
	private paneOnRightEdge(): boolean {
		return (this.side === 'right') !== isRtl(this);
	}

	/**
	 * @remarks Left and Right move the separator, as in `RuiWindowSplitter`: read through `logicalArrowKey`, the key
	 * toward the inline end widens a pane at the inline start (`side="left"`) and narrows one at the inline end
	 * (`side="right"`). In a left-to-right layout ArrowLeft widens a right-side pane, and in a right-to-left one
	 * ArrowLeft widens a left-side pane, so the keys agree with a drag of the handle.
	 */
	@onEvent({ ref: 'handle', type: 'keydown' })
	onHandleKeydown(event: Event): void {
		const keyboardEvent = event as KeyboardEvent;
		const current = this.paneWidth();
		const step = keyboardEvent.shiftKey ? KEYBOARD_STEP_LARGE : KEYBOARD_STEP;
		const widthTowardInlineEnd = this.side === 'right' ? -step : step;
		const key = logicalArrowKey(keyboardEvent.key, this);
		let next = current;

		if (key === 'ArrowLeft') {
			next = current - widthTowardInlineEnd;
		} else if (key === 'ArrowRight') {
			next = current + widthTowardInlineEnd;
		} else if (keyboardEvent.key === 'Home') {
			next = this.minWidth;
		} else if (keyboardEvent.key === 'End') {
			next = this.maxWidth;
		} else {
			return;
		}

		event.preventDefault();
		this.applyWidth(next, true);
	}

	@onEvent({ ref: 'scrim', type: 'click' })
	onScrimClick(): void {
		if (this.isMobile) {
			this.setOpen(false);
		}
	}

	@onEvent({ selector: MENU_LINK_SELECTOR, type: 'click' })
	onMenuLinkClick(): void {
		if (this.isMobile) {
			this.setOpen(false);
		}
	}

	@onEvent({ document: true, type: 'keydown' })
	onHostKeydown(event: Event): void {
		const keyboardEvent = event as KeyboardEvent;
		if (isModifierPressed(keyboardEvent) && keyboardEvent.key.toLowerCase() === KEYBOARD_SHORTCUT) {
			keyboardEvent.preventDefault();
			this.toggle();
		}
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-sidebar': RuiSidebar;
	}
}
