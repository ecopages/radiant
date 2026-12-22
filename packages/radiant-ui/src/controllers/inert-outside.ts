import { queryFocusableCandidates } from './focusable-elements';

/** Marks an element that stays usable while a modal is open, with everything inside it. */
export const MODAL_KEEP_ATTRIBUTE = 'data-modal-keep';

const KEEP = `[${MODAL_KEEP_ATTRIBUTE}]`;
/** Regions that must not be inert behind a modal, or they would stop announcing. */
const LIVE = `[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"], [role="log"]`;

/** The elements `setInert` turned off, never one its author had already marked. */
const madeInert = new Set<HTMLElement>();

function canTurnOff(element: HTMLElement): boolean {
	return madeInert.has(element) || !element.inert;
}

/** @remarks A live region stays active, but the links and controls in it do not, or Tab could reach them. */
function collect(element: Element, into: HTMLElement[]): void {
	if (!(element instanceof HTMLElement) || element.matches(KEEP)) {
		return;
	}
	if (element.matches(LIVE)) {
		into.push(...queryFocusableCandidates(element).filter((item) => !item.closest(KEEP) && canTurnOff(item)));
		return;
	}
	if (element.querySelector(`${KEEP}, ${LIVE}`)) {
		for (const child of element.children) {
			collect(child, into);
		}
		return;
	}
	if (canTurnOff(element)) {
		into.push(element);
	}
}

/** What a modal rooted at `root` turns off now: the page around it, less live regions, marked elements and what is already inert. */
export function elementsOutside(root: HTMLElement): HTMLElement[] {
	const outside: HTMLElement[] = [];
	for (let node = root; node !== document.body && node.parentElement; node = node.parentElement) {
		for (const sibling of node.parentElement.children) {
			if (sibling !== node) {
				collect(sibling, outside);
			}
		}
	}
	return outside;
}

/**
 * Makes exactly `elements` inert, giving back what an earlier call turned off and this one leaves out.
 *
 * @remarks Writes only what changes, because `ModalController` observes `inert` and calls this again.
 */
export function setInert(elements: readonly HTMLElement[]): void {
	const next = new Set(elements);
	for (const element of madeInert) {
		if (!next.has(element)) {
			element.inert = false;
			madeInert.delete(element);
		}
	}
	for (const element of next) {
		if (!madeInert.has(element)) {
			element.inert = true;
			madeInert.add(element);
		}
	}
}

/** Whether something other than an open modal closed off the place `root` sits in: a `hidden` or `inert` ancestor. */
export function isClosedOff(root: HTMLElement): boolean {
	for (let node = root.parentElement; node; node = node.parentElement) {
		if (node.hidden || (node.inert && !madeInert.has(node))) {
			return true;
		}
	}
	return !root.isConnected;
}
