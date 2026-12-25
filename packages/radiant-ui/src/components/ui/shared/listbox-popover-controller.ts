import { uniqueId } from '@/lib/unique-id';
import { bindController, type Controller, type ControllerHost } from '../../../controllers/controller';
import type { DismissReason } from '../../../controllers/dismiss-controller';
import { EventListenerController } from '../../../controllers/event-listener-controller';
import { PopoverController } from '../../../controllers/popover-controller';
import { wrapCollectionIndex } from '../../../controllers/collection-index';
import { isTextEntry } from '../../../controllers/roving-tabindex';
import { createTypeahead, isTypeaheadKey } from '@/lib/typeahead';
import {
	clearCollectionActive,
	getVisibleCollectionOptions,
	setCollectionActive,
} from '../../../controllers/collection-navigation';

/** Which option becomes active when the popup opens. */
export type ListboxActivation = 'first' | 'last' | 'none';

/** The elements and state a `ListboxPopoverController` reads from the select or combobox that owns it. */
export type ListboxPopoverControllerConfig = {
	getAnchor: () => HTMLElement | null;
	getFloating: () => HTMLElement | null;
	getOpen: () => boolean;
	getOptions: () => HTMLElement[];
	getActiveDescendantHost: () => HTMLElement | null;
	getOptionIdPrefix: () => string;
	/** Whether the popup moves out of its place while open. Defaults to `false`; `updateConfig` changes it. */
	portal?: boolean;
	/** Where a portaled popup goes. Read each time the popup opens; `document.body` when omitted or `null`. */
	getPortalContainer?: () => ParentNode | null;
	/** Called on a pointer press outside the anchor and popup, or focus leaving them. Escape stays with the owner's key handling. */
	onDismiss?: (reason: DismissReason, event: Event) => void;
	/** Called with the option that was clicked, or that `pickActive()` found. It may be a disabled one. */
	onPick?: (option: HTMLElement) => void;
};

/** The policy and callbacks `handleKeydown` applies for one key press. */
export type ListboxKeydownConfig = {
	isOpen: boolean;
	canUseSpace: boolean;
	/**
	 * Whether Tab picks the active option; Tab always leaves, and the popup closes.
	 *
	 * @remarks A toggling owner (a multiple-selection control) must pass `false`: `onSelectActive` would
	 * toggle the active option, dropping a pick the user already made.
	 */
	tabSelectsActive: boolean;
	enterWhenClosed: 'open' | 'ignore';
	enterWithoutActive: 'close' | 'ignore';
	onOpen: (activation?: ListboxActivation) => void;
	onClose: (reason: 'arrow' | 'escape' | 'enter' | 'tab') => void;
	onSelectActive: () => void;
	onEscapeWhenClosed?: () => boolean;
	/**
	 * Turns on type-to-find for this key press: a typed character opens the popup when it is closed and makes the
	 * next visible option whose label starts with it active, and characters typed quickly match a prefix.
	 *
	 * @remarks Never runs for a key pressed in a text field or with Alt, Ctrl or Meta held, so an owner with a search
	 * field leaves the characters to it.
	 */
	getOptionLabel?: (option: HTMLElement) => string;
};

/**
 * Shared state and interaction plumbing for listbox-backed popovers.
 *
 * @remarks Select and combobox intentionally keep their selection and filtering
 * policies local. This controller owns only the state machine both controls must
 * agree on: showing and hiding the popup, active-descendant navigation, the pointer over its options, popover
 * positioning, and dismissal. The owner keeps the open state and changes it before it calls `show()` or `hide()`.
 * `syncPopoverPosition()` does nothing until `attach()`, and nothing after `destroy()`. A host built with
 * `createListboxPopoverController` attaches on every connect, so an element that is moved or reconnected positions
 * its popup again.
 */
export class ListboxPopoverController implements Controller {
	private readonly config: ListboxPopoverControllerConfig;
	private readonly popoverController: PopoverController;
	private activeIndex = -1;
	private visualFocus = false;
	private readonly typeahead = createTypeahead();

	/**
	 * @remarks The popup is a listener target of its own, because a portaled popup is outside the host and its events
	 * never bubble through it. The first attach can come before the popup exists (markup added after the host is in
	 * the document), so `show()` attaches again to find it.
	 */
	private readonly popupListener = new EventListenerController({
		getTarget: () => this.getFloatingElement(),
		type: ['pointerover', 'mousedown', 'click'],
		listener: (event) => this.onPopupEvent(event),
	});

	constructor(config: ListboxPopoverControllerConfig) {
		this.config = config;
		this.popoverController = new PopoverController({
			getAnchor: config.getAnchor,
			getFloating: config.getFloating,
			getOpen: config.getOpen,
			getPlacement: () => 'bottom-start',
			gap: 4,
			matchAnchorWidth: true,
			portal: config.portal ?? false,
			getPortalContainer: config.getPortalContainer,
			onDismiss: config.onDismiss,
			dismissOn: ['pointer', 'focus'],
		});
	}

	/** Changes whether the popup portals, from the next `syncPopoverPosition()`. */
	updateConfig(patch: Pick<ListboxPopoverControllerConfig, 'portal'>): void {
		this.popoverController.updateConfig({ portal: patch.portal ?? false });
	}

	attach(): void {
		this.popoverController.attach();
		this.popupListener.attach();
	}

	/** Shows the popup at its anchor and makes the first or last option active, or none. */
	show(activation: ListboxActivation = 'none'): void {
		this.getFloatingElement()?.removeAttribute('hidden');
		this.popupListener.attach();
		this.ensureOptionIds();
		this.syncPopoverPosition();
		if (activation === 'none') {
			this.clearActiveOption();
			return;
		}
		this.setActiveOption(activation === 'first' ? 0 : this.getVisibleOptions().length - 1);
	}

	/** Hides the popup, with no option left active. */
	hide(): void {
		this.getFloatingElement()?.setAttribute('hidden', '');
		this.clearActiveOption();
		this.syncPopoverPosition();
	}

	/** Reports the active option to `onPick`, as a click on it does. */
	pickActive(): void {
		const option = this.getVisibleOptions()[this.activeIndex];
		if (option) {
			this.config.onPick?.(option);
		}
	}

	/**
	 * The popup now: the element `getFloating` finds, or, while it is portaled and the host cannot find it, the
	 * portal's mounted node, including during the exit transition. `null` when the host has no popup.
	 */
	getFloatingElement(): HTMLElement | null {
		return this.popoverController.getFloatingElement();
	}

	get activeOptionIndex(): number {
		return this.activeIndex;
	}

	get hasVisualFocus(): boolean {
		return this.visualFocus;
	}

	/**
	 * Gives each option without an id one of its own, which it keeps.
	 *
	 * @remarks The id does not follow the option's place: options come and go, and one that moved up would share its id
	 * with the one that took its place.
	 */
	ensureOptionIds(): void {
		for (const option of this.config.getOptions()) {
			if (!option.id) {
				option.id = uniqueId(this.config.getOptionIdPrefix());
			}
		}
	}

	getVisibleOptions(): HTMLElement[] {
		return getVisibleCollectionOptions(this.config.getOptions());
	}

	clearActiveOption(): void {
		this.activeIndex = -1;
		this.visualFocus = false;
		clearCollectionActive(this.config.getOptions(), this.config.getActiveDescendantHost());
	}

	setActiveOption(index: number): void {
		const visible = this.getVisibleOptions();
		if (index < 0 || index >= visible.length) {
			this.clearActiveOption();
			return;
		}

		this.activeIndex = index;
		this.visualFocus = true;
		setCollectionActive(
			this.config.getOptions(),
			visible,
			index,
			this.config.getActiveDescendantHost(),
			this.config.getOptionIdPrefix(),
		);
	}

	moveActive(direction: 1 | -1, onOpen: (activation: ListboxActivation) => void): void {
		const visible = this.getVisibleOptions();
		if (!visible.length) {
			return;
		}

		if (!this.config.getOpen()) {
			onOpen(direction === 1 ? 'first' : 'last');
			return;
		}

		if (this.visualFocus) {
			this.setActiveOption(wrapCollectionIndex(this.activeIndex, direction, visible.length));
			return;
		}

		this.setActiveOption(direction === 1 ? 0 : visible.length - 1);
	}

	/** Handles the APG keys shared by select-only and autocomplete listboxes. */
	handleKeydown(event: KeyboardEvent, options: ListboxKeydownConfig): void {
		if (this.findByTyping(event, options)) return;
		if (event.ctrlKey || event.shiftKey || event.metaKey) return;
		const handler = this.keydownHandlers[event.key];
		handler?.call(this, event, options);
	}

	private readonly keydownHandlers: Record<string, (event: KeyboardEvent, options: ListboxKeydownConfig) => void> = {
		ArrowDown: this.handleArrowKey,
		ArrowUp: this.handleArrowKey,
		Escape: this.handleEscapeKey,
		Enter: this.handleActivationKey,
		' ': this.handleActivationKey,
		Tab: this.handleTabKey,
	};

	private handleArrowKey(event: KeyboardEvent, options: ListboxKeydownConfig): void {
		event.preventDefault();
		event.stopPropagation();
		const direction = event.key === 'ArrowDown' ? 1 : -1;
		if (event.altKey) {
			this.handleModifiedArrow(direction, options);
			return;
		}
		this.moveActive(direction, (activation) => options.onOpen(activation));
	}

	private handleModifiedArrow(direction: 1 | -1, options: ListboxKeydownConfig): void {
		if (direction === 1 && !options.isOpen) options.onOpen();
		if (direction === -1 && options.isOpen) options.onClose('arrow');
	}

	/**
	 * @remarks
	 * Escape stays in this key handler instead of `DismissController` because it runs only for keys pressed on the
	 * control and lets the combobox clear its text through `onEscapeWhenClosed`, which returns whether it did.
	 * The default is prevented only when the key did something. A closed control leaves Escape alone so an
	 * enclosing dialog or popover can still close, since `DismissController` skips a prevented Escape.
	 */
	private handleEscapeKey(event: KeyboardEvent, options: ListboxKeydownConfig): void {
		if (options.isOpen) {
			event.preventDefault();
			options.onClose('escape');
		} else if (options.onEscapeWhenClosed?.()) {
			event.preventDefault();
		}
	}

	private handleActivationKey(event: KeyboardEvent, options: ListboxKeydownConfig): void {
		if (event.key === ' ' && !options.canUseSpace) return;
		if (!options.isOpen && options.enterWhenClosed === 'open') {
			event.preventDefault();
			options.onOpen();
			return;
		}
		if (!options.isOpen) return;
		if (this.hasActiveOption()) {
			event.preventDefault();
			options.onSelectActive();
			return;
		}
		if (event.key === 'Enter' && options.enterWithoutActive === 'close') {
			event.preventDefault();
			options.onClose('enter');
		}
	}

	private handleTabKey(_event: KeyboardEvent, options: ListboxKeydownConfig): void {
		if (!options.isOpen) return;
		if (this.hasActiveOption() && options.tabSelectsActive) options.onSelectActive();
		options.onClose('tab');
	}

	private findByTyping(event: KeyboardEvent, options: ListboxKeydownConfig): boolean {
		const getLabel = options.getOptionLabel;
		if (!getLabel || !isTypeaheadKey(event) || isTextEntry(event.target)) return false;
		const visible = this.getVisibleOptions();
		const current = this.hasActiveOption() ? this.activeIndex : -1;
		const index = this.typeahead.match(
			event.key,
			visible.map((option) => getLabel(option)),
			current,
		);
		if (index < 0) return false;
		event.preventDefault();
		if (!options.isOpen) options.onOpen();
		this.setActiveOption(index);
		return true;
	}

	private hasActiveOption(): boolean {
		return this.visualFocus && Boolean(this.getVisibleOptions()[this.activeIndex]);
	}

	syncPopoverPosition(): void {
		this.popoverController.sync();
	}

	destroy(): void {
		this.popoverController.destroy();
		this.popupListener.destroy();
	}

	/** @remarks A press on an option must not take focus from the control, which keeps it while the popup is open. */
	private onPopupEvent(event: Event): void {
		const option = event.target instanceof Element && event.target.closest<HTMLElement>('[role="option"]');
		if (!option) {
			return;
		}
		if (event.type === 'mousedown') {
			event.preventDefault();
		} else if (event.type === 'click') {
			this.config.onPick?.(option);
		} else if (this.config.getOpen()) {
			const index = this.getVisibleOptions().indexOf(option);
			if (index >= 0) {
				this.setActiveOption(index);
			}
		}
	}
}

/**
 * Creates a `ListboxPopoverController` that attaches when `host` connects and is destroyed when it disconnects.
 *
 * @example
 * ```ts
 * // in a RadiantElement subclass
 * private readonly listbox = createListboxPopoverController(this, {
 *   getAnchor: () => this.input,
 *   getFloating: () => this.popup,
 *   getOpen: () => this.open,
 *   getOptions: () => [...this.popup.querySelectorAll<HTMLElement>('[role="option"]')],
 *   getActiveDescendantHost: () => this.input,
 *   getOptionIdPrefix: () => 'pick',
 * });
 * ```
 */
export function createListboxPopoverController(
	host: ControllerHost,
	config: ListboxPopoverControllerConfig,
): ListboxPopoverController {
	return bindController(host, new ListboxPopoverController(config));
}
