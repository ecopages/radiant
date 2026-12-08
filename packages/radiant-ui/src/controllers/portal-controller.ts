import { bindController, type Controller, type ControllerHost } from './controller';
import { isRtl } from './direction';

/** The node a `PortalController` moves and the container it moves it to. */
export type PortalControllerConfig = {
	/** Resolved on every `attach()`; `null` mounts nothing, such as a node the view has not stamped yet. */
	getNode: () => HTMLElement | null;
	/** Where the node goes. Resolved on every `attach()`; `document.body` when omitted. */
	getContainer?: () => ParentNode;
	/**
	 * The element whose direction the node takes, such as the anchor of a popover that sits elsewhere. Resolved on
	 * every `attach()`; the node's own place when omitted or `null`.
	 */
	getDirectionSource?: () => Element | null;
};

const DARK_CLASS = 'dark';
const LIGHT_CLASS = 'light';
const THEME_ATTRIBUTE = 'data-theme';
const DIR_ATTRIBUTE = 'dir';
const COLOR_SCHEME_PROPERTY = 'color-scheme';
const KNOB_PREFIX = '--rui-';

/** What `attach()` put on the node, so `destroy()` takes back exactly that. */
type CarriedTheme = {
	dark: boolean;
	attribute: boolean;
	direction: boolean;
	colorScheme: boolean;
	properties: string[];
};

const origins = new WeakMap<Node, Comment>();

/**
 * Sets the direction `source` resolves to on `node`, as `dir="rtl"` or `dir="ltr"`, and returns whether it did.
 *
 * @remarks Only when `source` or an ancestor has a `dir` attribute and the node has none: without one the page's
 * own direction reaches the node in its new container too.
 */
function carryDirection(node: HTMLElement, source: Element | null): boolean {
	if (node.hasAttribute(DIR_ATTRIBUTE) || !source?.closest(`[${DIR_ATTRIBUTE}]`)) return false;
	node.setAttribute(DIR_ATTRIBUTE, isRtl(source) ? 'rtl' : 'ltr');
	return true;
}

/**
 * Sets `scheme`, the `color-scheme` the node resolved in its old place, inline on `node` and returns whether it did.
 *
 * @remarks Only when the node, now in its container, resolves another scheme and has no inline `color-scheme`. Theme
 * colors switch with `light-dark()`, so a node opened from a dark region of a light page keeps the dark values
 * whatever marked the region: an inline `color-scheme`, a class or an attribute rule.
 */
function carryColorScheme(node: HTMLElement, scheme: string): boolean {
	if (node.style.colorScheme || getComputedStyle(node).colorScheme === scheme) return false;
	node.style.colorScheme = scheme;
	return true;
}

/**
 * Where the nearest portaled node at or above `node` came from, or `null` when none is mounted by a
 * `PortalController`.
 *
 * @remarks
 * The result is the placeholder that marks the node's old place, so it is inside whatever the node was inside.
 * `DismissController` uses it to treat a portaled popup as part of the surface it came from.
 */
export function portalOrigin(node: Node): Comment | null {
	for (let current: Node | null = node; current; current = current.parentNode) {
		const origin = origins.get(current);
		if (origin) {
			return origin;
		}
	}
	return null;
}

/**
 * Whether `node` is inside `root`, counting a node a `PortalController` moved out of `root` (or out of a portaled
 * node that is itself inside `root`) as inside.
 *
 * @remarks
 * One lookup for every question of the form "is this part of that surface": it walks from `node` through the
 * places portaled nodes came from, so a popup of a select, combobox or date picker counts as inside the element
 * that owns it, as a React portal bubbles to its parent. `DismissController` and `FocusWithinController` ask it.
 */
export function isWithin(root: Node, node: Node): boolean {
	for (let current: Node | null = node; current; current = portalOrigin(current)) {
		if (root.contains(current)) {
			return true;
		}
	}
	return false;
}

/**
 * Moves a surface out of its container, for example to `document.body` so it stacks above the page, and puts it
 * back on `destroy()`.
 *
 * @remarks
 * `attach()` leaves a comment where the node was and appends the node to the container, so `destroy()` restores
 * the original position among its siblings. Attaching again with the same node, or destroying twice, changes nothing; attaching again after the getter returns another node puts the old one back and mounts the new one.
 *
 * Theming rule: a node that leaves its ancestors loses what they set, so `attach()` carries five things onto
 * the node and `destroy()` removes them again. They are the `dark` class when the nearest ancestor marked `dark` or
 * `light` is marked `dark`, the `data-theme` attribute of the nearest ancestor that has it, every `--rui-*` custom property that an ancestor sets inline (nearest wins), the
 * `color-scheme` the node resolved in its old place, set inline when the container resolves another one, and,
 * when an ancestor has a `dir` attribute, the direction of its old place (`isRtl`), or of `getDirectionSource()`,
 * as `dir="rtl"` or `dir="ltr"`, so a surface opened from a right-to-left section stays right to left and `:dir()`
 * rules match it.
 * Anything the node already has is kept as it is. Stylesheet rules scoped to an ancestor
 * (`.card { --rui-x: ... }`) cannot be listed from the DOM and do not travel; DESIGN.md puts the `--rui-*`
 * defaults and overrides of a portaled surface on the surface class for that reason.
 *
 * While mounted, `portalOrigin(node)` answers where the node came from, so {@link isWithin} counts a portaled popup as part of the surface it left, as a React portal bubbles to its parent.
 *
 * `destroy()` skips the move back when something removed the comment in the meantime, such as a re-render of the
 * origin, and still takes the carried theme off the node.
 *
 * @example
 * ```ts
 * const portal = new PortalController({ getNode: () => dialog });
 * portal.attach(); // `dialog` is now a child of `document.body`
 * portal.destroy(); // and back among its old siblings
 * ```
 */
export class PortalController implements Controller {
	private readonly config: PortalControllerConfig;
	private mounted: { node: HTMLElement; placeholder: Comment; theme: CarriedTheme } | null = null;

	constructor(config: PortalControllerConfig) {
		this.config = config;
	}

	get isMounted(): boolean {
		return this.mounted !== null;
	}

	/** The node `attach()` moved out and `destroy()` has not returned yet, or `null` when nothing is mounted. */
	get mountedNode(): HTMLElement | null {
		return this.mounted?.node ?? null;
	}

	/**
	 * @remarks
	 * Attaching again moves to the node the getter returns now: the previous node goes back to its place, and a
	 * getter that returns `null` leaves nothing mounted. Mounts nothing for a node without a parent, such as a
	 * surface a re-render replaced: it has no place to return to, and moving it would leave a stale node in the
	 * container for good.
	 */
	attach(): void {
		const node = this.config.getNode();
		if (this.mounted?.node === node) {
			return;
		}
		this.destroy();
		if (!node?.parentNode) {
			return;
		}
		const placeholder = document.createComment('rui-portal');
		node.before(placeholder);
		const scheme = getComputedStyle(node).colorScheme;
		const theme = this.carryTheme(node);
		(this.config.getContainer?.() ?? document.body).appendChild(node);
		theme.colorScheme = carryColorScheme(node, scheme);
		this.mounted = { node, placeholder, theme };
		origins.set(node, placeholder);
	}

	destroy(): void {
		if (!this.mounted) {
			return;
		}
		const { node, placeholder, theme } = this.mounted;
		this.mounted = null;
		origins.delete(node);
		if (theme.dark) node.classList.remove(DARK_CLASS);
		if (theme.attribute) node.removeAttribute(THEME_ATTRIBUTE);
		if (theme.direction) node.removeAttribute(DIR_ATTRIBUTE);
		if (theme.colorScheme) node.style.removeProperty(COLOR_SCHEME_PROPERTY);
		theme.properties.forEach((name) => node.style.removeProperty(name));
		if (placeholder.parentNode) {
			placeholder.replaceWith(node);
		}
	}

	private carryTheme(node: HTMLElement): CarriedTheme {
		const carried: CarriedTheme = {
			dark: false,
			attribute: false,
			direction: carryDirection(node, this.config.getDirectionSource?.() ?? node.parentElement),
			colorScheme: false,
			properties: [],
		};
		const seen = new Set<string>();
		if (inheritsDark(node)) {
			node.classList.add(DARK_CLASS);
			carried.dark = true;
		}
		for (let ancestor = node.parentElement; ancestor; ancestor = ancestor.parentElement) {
			const theme = ancestor.getAttribute(THEME_ATTRIBUTE);
			if (theme !== null && !carried.attribute && !node.hasAttribute(THEME_ATTRIBUTE)) {
				node.setAttribute(THEME_ATTRIBUTE, theme);
				carried.attribute = true;
			}
			for (const name of Array.from(ancestor.style)) {
				if (!name.startsWith(KNOB_PREFIX) || seen.has(name)) continue;
				seen.add(name);
				if (node.style.getPropertyValue(name)) continue;
				node.style.setProperty(name, ancestor.style.getPropertyValue(name));
				carried.properties.push(name);
			}
		}
		return carried;
	}
}

/** Whether the node has no scheme class of its own and the nearest ancestor marked `dark` or `light` is `dark`. */
function inheritsDark(node: HTMLElement): boolean {
	if (node.classList.contains(DARK_CLASS) || node.classList.contains(LIGHT_CLASS)) {
		return false;
	}
	const marked = node.parentElement?.closest(`.${DARK_CLASS}, .${LIGHT_CLASS}`);
	return marked?.classList.contains(DARK_CLASS) ?? false;
}

/**
 * Creates a `PortalController` that moves the node when `host` connects and puts it back when it disconnects.
 *
 * @example
 * ```ts
 * // in a RadiantElement subclass
 * createPortalController(this, { getNode: () => this.panel }); // panel moves to document.body while connected
 * ```
 */
export function createPortalController(host: ControllerHost, config: PortalControllerConfig): PortalController {
	return bindController(host, new PortalController(config));
}
