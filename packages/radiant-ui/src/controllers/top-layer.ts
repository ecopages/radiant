/** What this package shows in the browser's top layer, from the lowest to the one on top. */
const layer: HTMLElement[] = [];
/** Shown above every modal while one is in the top layer, such as a toaster. */
const alwaysAbove = new Set<HTMLElement>();
/** The elements whose exit still plays, each with the exit it waits for. */
const leaving = new Map<HTMLElement, object>();

function putOnTop(element: HTMLElement): void {
	drop(element);
	element.popover = 'manual';
	element.showPopover();
	layer.push(element);
}

/** @remarks Removing the attribute also hides the popover, so the element is back in its place in one step. */
function drop(element: HTMLElement): void {
	const index = layer.indexOf(element);
	if (index !== -1) {
		layer.splice(index, 1);
		element.removeAttribute('popover');
	}
}

function syncAlwaysAbove(): void {
	const highest = layer.findLastIndex((element) => !alwaysAbove.has(element));
	for (const element of alwaysAbove) {
		if (highest === -1) {
			drop(element);
		} else if (layer.indexOf(element) < highest) {
			putOnTop(element);
		}
	}
}

/** Whether something that closed is still in the top layer, playing its exit. */
export function hasExitInTopLayer(): boolean {
	return leaving.size > 0;
}

/**
 * Shows exactly `elements` in the top layer, the last one on top, beside what is playing its exit there.
 *
 * @remarks
 * The order in the top layer is the order of entry and no `z-index` changes it, so an element in the wrong place
 * enters again. One that is in place is left alone.
 */
export function showInTopLayer(elements: readonly HTMLElement[]): void {
	for (const element of [...layer]) {
		if (!elements.includes(element) && !leaving.has(element) && !alwaysAbove.has(element)) {
			drop(element);
		}
	}
	let below = -1;
	for (const element of elements) {
		leaving.delete(element);
		if (layer.indexOf(element) <= below) {
			putOnTop(element);
		}
		below = layer.indexOf(element);
	}
	syncAlwaysAbove();
}

/**
 * Lets `element` stay in the top layer until the transitions on `root` have ended, then calls `onExited`, whose
 * `showInTopLayer` takes it out. Showing it again first cancels this.
 *
 * @remarks The CSS `overlay` property would do this, but only Chromium has it. Without the wait, a modal would drop
 * back into the ancestor that confines it for the length of its exit.
 * Other animations may never end, and Safari reports them even for a root that was removed.
 */
export function leaveTopLayer(element: HTMLElement, root: HTMLElement, onExited: () => void): void {
	const exit = {};
	leaving.set(element, exit);
	const transitions = root.getAnimations().filter((animation) => animation instanceof CSSTransition);
	void Promise.allSettled(transitions.map((transition) => transition.finished)).then(() => {
		if (leaving.get(element) === exit) {
			leaving.delete(element);
			onExited();
		}
	});
}

/** Keeps `element` above every modal in the top layer, or stops doing so. */
export function keepAboveModals(element: HTMLElement, keep: boolean): void {
	if (keep) {
		alwaysAbove.add(element);
		syncAlwaysAbove();
	} else if (alwaysAbove.delete(element)) {
		drop(element);
	}
}
