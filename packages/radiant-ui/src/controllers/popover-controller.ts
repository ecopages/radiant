import { bindController, type Controller, type ControllerHost } from './controller';
import { DismissController, type DismissReason } from './dismiss-controller';
import { attachFloating, getAnchorElement, type FloatingAnchor } from './floating-position';
import type { RuiPlacement } from './placement';
import { PortalController } from './portal-controller';

/**
 * A modal surface: what a popup opened from inside it is portaled into by default.
 *
 * @remarks
 * `dialog:modal` is the native `showModal()` case, which sets no `aria-modal` and renders in the top layer, above
 * anything in `document.body`.
 */
const MODAL_SURFACE = '[aria-modal="true"], dialog:modal';

/** The anchor, floating surface, open state and placement a `PopoverController` reads from its owner. */
export type PopoverControllerConfig = {
	/** What the surface opens beside. A press on an element counts as inside; a press on the element of a point does not. */
	getAnchor: () => FloatingAnchor | null;
	getFloating: () => HTMLElement | null;
	getOpen: () => boolean;
	getPlacement: () => RuiPlacement;
	gap?: number;
	/**
	 * Moves the surface to the portal container while it is open. Default `true`, unlike `portal` on the listbox and
	 * calendar controllers, which default to `false`; pass `false` to keep the surface where it is.
	 */
	portal?: boolean;
	matchAnchorWidth?: boolean;
	/**
	 * Where the surface goes while it is open. Read each time the popover opens, so a container that exists only
	 * later still works. When omitted or when it returns `null`: the nearest `[aria-modal="true"]` or open modal
	 * `<dialog>` ancestor of the anchor, so a popup opened inside a modal stacks above it (a body-level popup sits
	 * below the modal's z-index or its top layer), else `document.body`.
	 */
	getPortalContainer?: () => ParentNode | null;
	/**
	 * Called when the user dismisses the open popover. Dismissal listens only when this is set, and only while
	 * `getOpen()` is true. Read in `attach()`, so `updateConfig` cannot change it.
	 */
	onDismiss?: (reason: DismissReason, event: Event) => void;
	/** Which dismissals `onDismiss` hears about. Defaults to all of them. Read once, when the controller is created. */
	dismissOn?: readonly DismissReason[];
};

/**
 * Headless popover lifecycle: portal mount, floating position, dismissal, and teardown.
 *
 * @remarks
 * `sync()` does nothing until `attach()`, and nothing after `destroy()`, so an element that is not connected never
 * mounts a portal or registers floating listeners. `destroy()` removes the floating listeners and observer, returns
 * a portaled surface to its place. Dismissal is delegated to a
 * `DismissController` over the anchor and the floating surface, attached with the popover. Its listeners sit on
 * `document`, so a surface portaled out of the host element still counts as inside: focus moving within it does
 * not dismiss, and focus leaving it does. A popup portaled out of this surface by another controller counts as
 * inside it, so working in a nested select does not dismiss the popover around it.
 */
export class PopoverController implements Controller {
	private attached = false;
	private config: PopoverControllerConfig;
	private cleanupFloating: (() => void) | null = null;
	private readonly portal: PortalController;
	private exitToken: object | null = null;
	private readonly dismissal: DismissController;

	constructor(config: PopoverControllerConfig) {
		this.config = config;
		this.portal = new PortalController({
			getNode: () => this.resolveFloating(),
			getContainer: () =>
				this.config.getPortalContainer?.() ??
				this.getAnchorElement()?.closest<HTMLElement>(MODAL_SURFACE) ??
				document.body,
			getDirectionSource: () => this.getAnchorElement(),
		});
		this.dismissal = new DismissController({
			getSurface: () => this.resolveFloating(),
			getRelated: () => {
				const anchor = this.config.getAnchor();
				return anchor instanceof HTMLElement ? [anchor] : [];
			},
			getOpen: () => this.config.getOpen(),
			onDismiss: (reason, event) => this.config.onDismiss?.(reason, event),
			triggers: config.dismissOn,
		});
	}

	/** Replaces config fields that are read on every `sync()`; `onDismiss` and `dismissOn` are fixed at construction. */
	updateConfig(patch: Partial<Omit<PopoverControllerConfig, 'onDismiss' | 'dismissOn'>>): void {
		this.config = { ...this.config, ...patch };
	}

	attach(): void {
		this.attached = true;
		if (this.config.onDismiss) {
			this.dismissal.attach();
		}
	}

	sync(): void {
		if (!this.attached) {
			return;
		}
		const floating = this.resolveFloating();
		if (!floating) {
			return;
		}

		const open = this.config.getOpen();
		if (!open) {
			this.teardownFloating();
			floating.toggleAttribute('hidden', true);
			this.releasePortalAfterExit(floating);
			return;
		}

		this.exitToken = null;

		const anchor = this.config.getAnchor();
		if (!anchor) {
			return;
		}

		floating.toggleAttribute('hidden', false);

		const usePortal = this.config.portal !== false;
		if (usePortal) {
			this.portal.attach();
		} else {
			this.portal.destroy();
		}

		this.teardownFloating();
		this.cleanupFloating = this.position(anchor, floating);
	}

	/**
	 * Decides where the open surface sits. Runs from `sync()` each time the popover is open, after the portal mount and the surface is shown.
	 *
	 * @remarks Override to place the surface by your own rule. Return a cleanup function; it runs before the next `position()`, when the popover closes and on `destroy()`. The default keeps the surface beside the anchor with `attachFloating`, using the configured placement, gap and `matchAnchorWidth`.
	 */
	protected position(anchor: FloatingAnchor, floating: HTMLElement): () => void {
		return attachFloating({
			anchor,
			floating,
			getPlacement: this.config.getPlacement,
			gap: this.config.gap ?? 8,
			matchAnchorWidth: this.config.matchAnchorWidth,
		});
	}

	contains(node: Node | null): boolean {
		return this.dismissal.contains(node);
	}

	/** Whether `target` is not a node, or is outside the anchor and floating surface. */
	isOutside(target: EventTarget | null): boolean {
		return this.dismissal.isOutside(target);
	}

	/**
	 * The floating surface now: the element `getFloating` finds, or, while the surface is portaled out of its owner
	 * and the owner can no longer find it, the portal's mounted node.
	 *
	 * @remarks
	 * Covers the whole open cycle, including the exit transition, when the surface is still in the portal container.
	 * It is `null` once the surface is back in place and `getFloating` finds nothing. Nothing is remembered between
	 * calls, so a surface the owner replaced is never returned stale.
	 */
	getFloatingElement(): HTMLElement | null {
		return this.resolveFloating();
	}

	/**
	 * Ends the current open cycle: removes the floating listeners and returns a portaled surface to its place.
	 *
	 * @remarks
	 * Unlike `destroy()` the controller stays attached and `sync()` mounts the surface again. For a popover that closes
	 * one branch of a tree, such as a submenu, without ending the controller.
	 */
	teardown(): void {
		this.exitToken = null;
		this.teardownFloating();
		this.portal.destroy();
	}

	destroy(): void {
		this.attached = false;
		this.dismissal.destroy();
		this.teardown();
	}

	private getAnchorElement(): HTMLElement | null {
		const anchor = this.config.getAnchor();
		return anchor && getAnchorElement(anchor);
	}

	private resolveFloating(): HTMLElement | null {
		return this.config.getFloating() ?? this.portal.mountedNode;
	}

	/**
	 * Keeps the portaled surface in its container until its exit transition ends.
	 *
	 * @remarks Moving a node back to its placeholder detaches it, which drops the running transition and skips the
	 * exit. Without animations (reduced motion, classic themes) the unmount stays synchronous.
	 */
	private releasePortalAfterExit(floating: HTMLElement): void {
		if (!this.portal.isMounted) {
			return;
		}
		const animations = floating.getAnimations();
		if (animations.length === 0) {
			this.teardown();
			return;
		}
		const token = {};
		this.exitToken = token;
		void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
			if (this.exitToken === token) {
				this.teardown();
			}
		});
	}

	private teardownFloating(): void {
		this.cleanupFloating?.();
		this.cleanupFloating = null;
	}
}

/**
 * Creates a `PopoverController` that attaches when `host` connects and is destroyed when it disconnects.
 *
 * @example
 * ```ts
 * // in a RadiantElement subclass
 * private readonly popover = createPopoverController(this, {
 *   getAnchor: () => this.trigger,
 *   getFloating: () => this.panel,
 *   getOpen: () => this.open,
 *   getPlacement: () => 'bottom-start',
 *   onDismiss: () => (this.open = false),
 * });
 * // call this.popover.sync() whenever `open` changes
 * ```
 */
export function createPopoverController(host: ControllerHost, config: PopoverControllerConfig): PopoverController {
	return bindController(host, new PopoverController(config));
}
