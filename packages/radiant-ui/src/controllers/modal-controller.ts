import type { Controller } from './controller';
import { DismissController } from './dismiss-controller';
import { FocusTrapController, type FocusTrapControllerConfig } from './focus-trap-controller';
import { isWithin } from './portal-controller';
import { elementsOutside, isClosedOff, setInert } from './inert-outside';
import { ScrollLockController } from './scroll-lock-controller';

/** The surface a `ModalController` makes modal, and what it calls back. */
export type ModalControllerConfig = Pick<
	FocusTrapControllerConfig,
	'getSurface' | 'getFocusable' | 'getStrict' | 'getReturnFocus'
> & {
	/**
	 * What stays active around the surface, such as the wrapper that also holds the backdrop. Defaults to the surface.
	 *
	 * @remarks An inert backdrop takes no press, so a backdrop beside the surface needs the wrapper here.
	 */
	getRoot?: () => HTMLElement | null;
	/** Escape reached this modal and no layer above it took the key. The owner closes, which calls `destroy()`. */
	onEscape: (event: Event) => void;
};

/** Every attached modal, from the lowest to the one on top. */
const opened: ModalController[] = [];

/** Read by the styles of a modal's root as `--z-modal` plus this, so the modal on top is painted on top. */
const LEVEL_PROPERTY = '--rui-modal-level';
/** The levels that fit between `--z-modal` and `--z-toast`. */
const MAX_LEVEL = 9;

/** Set while a modal is attached. */
let places: MutationObserver | null = null;

let turn = 0;
let turnEnds = false;

/** A number shared by the modals that open in one task. */
function currentTurn(): number {
	if (!turnEnds) {
		turnEnds = true;
		setTimeout(() => {
			turnEnds = false;
			turn += 1;
		});
	}
	return turn;
}

/**
 * Holds the page while a modal surface is open: call `attach()` when it opens and `destroy()` when it closes.
 *
 * @remarks
 * Focus moves into the surface and stays there, the page behind does not scroll and is `inert`, and Escape goes to
 * the innermost open layer. What was on the page when the modal opened becomes inert; what is added later, such as a
 * popup, stays usable until another modal opens over it. Elements marked `data-modal-keep` always stay usable. Live
 * regions keep announcing, with the links and controls in them turned off.
 *
 * With several modals open, only the one on top decides what is inert, so a modal may open outside the one below it.
 * They may close in any order: focus goes back past the ones that are gone. A modal inside a place that closed, such
 * as a dialog in a closed drawer or in a hidden tab panel, holds nothing until that place opens again. Modals that open in one task report in
 * no useful order, so they stack by their place in the document. The root of every modal carries its
 * level, from 0, as `--rui-modal-level`; add it to the root's `z-index` so the one on top is also painted there. A modal with
 * another open inside it takes that one's level, because the inner one cannot be painted above its container.
 *
 * The backdrop, the open state and its events belong to the owner. It has no `createX` factory, because a modal
 * attaches when it opens and not when its host connects. Release it from the host's cleanup too, so an element
 * removed while open does not leave the page locked.
 */
export class ModalController implements Controller {
	private readonly config: ModalControllerConfig;
	private readonly focusTrap: FocusTrapController;
	private readonly scrollLock: ScrollLockController;
	private readonly dismissal: DismissController;
	private root: HTMLElement | null = null;
	private turn = 0;
	private holding = false;
	private outside: readonly HTMLElement[] = [];
	private opener: HTMLElement | null = null;

	constructor(config: ModalControllerConfig) {
		this.config = config;
		this.focusTrap = new FocusTrapController({
			...config,
			getSurface: () => (ModalController.top() === this ? config.getSurface() : null),
			getReturnFocus: () => config.getReturnFocus?.() ?? this.opener,
		});
		this.scrollLock = new ScrollLockController();
		this.dismissal = new DismissController({
			getSurface: config.getSurface,
			getOpen: () => ModalController.top() === this,
			onDismiss: (_reason, event) => config.onEscape(event),
			triggers: ['escape'],
		});
	}

	/** Attaching twice, or with no surface yet, changes nothing. */
	attach(): void {
		const surface = this.config.getSurface();
		if (this.root || !surface) {
			return;
		}
		const root = this.config.getRoot?.() ?? surface;
		this.root = root;
		this.turn = currentTurn();
		const above = opened.findIndex((other) => this.isBelow(root, other));
		opened.splice(above === -1 ? opened.length : above, 0, this);
		ModalController.sync();
	}

	destroy(): void {
		const root = this.root;
		if (!root) {
			return;
		}
		opened.splice(opened.indexOf(this), 1);
		this.root = null;
		for (const other of opened) {
			if (root.contains(other.opener)) {
				other.opener = this.opener;
			}
		}
		ModalController.sync({ modal: this, root });
	}

	private isBelow(root: HTMLElement, other: ModalController): boolean {
		if (!other.root) {
			return false;
		}
		const isLater = root.compareDocumentPosition(other.root) & Node.DOCUMENT_POSITION_FOLLOWING;
		return root.contains(other.root) || (other.turn === this.turn && isLater !== 0);
	}

	private static shown(): ModalController[] {
		return opened.filter(({ root }) => root && !isClosedOff(root));
	}

	private static top(): ModalController | undefined {
		return ModalController.shown().at(-1);
	}

	/**
	 * Brings what every modal holds in line with which are open and shown.
	 *
	 * @remarks The page is given back before focus is returned, because an inert element refuses focus.
	 */
	private static sync(closed?: { modal: ModalController; root: HTMLElement }): void {
		const shown = ModalController.shown();
		for (const modal of shown) {
			modal.hold(shown.findLastIndex((other) => modal.root?.contains(other.root)));
		}
		setInert(shown.at(-1)?.outside ?? []);
		const leaving = opened.filter((modal) => modal.holding && !shown.includes(modal)).reverse();
		for (const modal of leaving) {
			modal.letGo();
			if (modal.root) {
				shown.at(-1)?.keepFocus(modal.root);
			}
		}
		if (closed) {
			closed.modal.letGo();
			shown.at(-1)?.keepFocus(closed.root);
		}
		ModalController.watchPlaces();
	}

	/** Keeps up with a place around a modal that closes or opens by itself, such as a tab panel or a sidebar. */
	private static watchPlaces(): void {
		if (opened.length === 0) {
			places?.disconnect();
			places = null;
			return;
		}
		if (!places) {
			places = new MutationObserver(() => ModalController.sync());
			places.observe(document, { subtree: true, attributes: true, attributeFilter: ['hidden', 'inert'] });
		}
	}

	/**
	 * Takes focus when the modal that closed above left it outside, as the inert page refuses it, or left it in
	 * itself, as a nested modal does while it animates out.
	 */
	private keepFocus(closedRoot: HTMLElement): void {
		if (!this.root) {
			return;
		}
		const focused = document.activeElement ?? document.body;
		const isLeaving = closedRoot.contains(focused) && !closedRoot.contains(this.root);
		if (isLeaving || !isWithin(this.root, focused)) {
			this.focusTrap.focusFirst();
		}
	}

	private hold(level: number): void {
		if (!this.root) {
			return;
		}
		this.root.style.setProperty(LEVEL_PROPERTY, String(Math.min(level, MAX_LEVEL)));
		if (this.holding) {
			return;
		}
		this.holding = true;
		this.opener = document.activeElement as HTMLElement | null;
		this.outside = elementsOutside(this.root);
		this.focusTrap.attach();
		this.scrollLock.attach();
		this.dismissal.attach();
	}

	private letGo(): void {
		if (!this.holding) {
			return;
		}
		this.holding = false;
		this.outside = [];
		this.dismissal.destroy();
		this.scrollLock.destroy();
		this.focusTrap.destroy();
		this.opener = null;
	}
}
