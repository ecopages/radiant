import { isPartOwnedBy } from './parts';

/**
 * Returns whether a bubbling event should fire a delegated listener on `root`.
 *
 * @remarks
 * Resolves text-node targets to their owning element, then uses `closest()` so a
 * click on a nested icon still matches a wrapping button. `matches()` alone
 * misses that case. The match must still be `root` or contained by it.
 */
export function eventMatchesDelegatedSelector(event: Event, root: Node, selector: string): boolean {
	const matched = closestFromTarget(event, selector);
	return Boolean(matched && (matched === root || root.contains(matched)));
}

function closestFromTarget(event: Event, selector: string): Element | null {
	const eventTarget = event.target;
	if (!(eventTarget instanceof Node)) return null;

	const elementTarget = eventTarget instanceof Element ? eventTarget : eventTarget.parentElement;
	return elementTarget?.closest(selector) ?? null;
}

/**
 * Returns whether a bubbling event happened inside a part named `ref` that `root` owns.
 *
 * @remarks
 * Walks up from the target to `root`, skipping same-named parts that another host owns, and accepts the
 * nearest one `root` owns. Matching by containment keeps an event on a nested host's part from firing the
 * outer handler unless that part sits inside an outer part of the same name, and lets a container part
 * hear events from nested hosts that reuse a common name such as `root` or `trigger`. A `data-ref` on
 * `root` itself never matches, unlike the selector path, which accepts `root`. The walk ends at `root`.
 * `selector` is the part's `partSelector(ref)`, built once by the caller rather than on every event.
 */
export function eventMatchesDelegatedRef(event: Event, root: Element, selector: string): boolean {
	let matched = closestFromTarget(event, selector);

	while (matched && matched !== root && root.contains(matched)) {
		if (isPartOwnedBy(matched, root)) {
			return true;
		}

		matched = matched.parentElement?.closest(selector) ?? null;
	}

	return false;
}

/**
 * Listens on `root` for the events `matches` accepts, and returns a cleanup.
 *
 * @remarks
 * `matches` runs in the capture phase, before any listener below `root`; `listener` runs in the phase `options`
 * names. A listener below `root`, such as a view's own `on:click`, can remove or move the element the event
 * happened on, and matching against the tree it left behind would skip `listener`. The capture listener is passive,
 * so it never delays scrolling. It is removed with `listener`, also when `options.signal` or `options.once` does it.
 * A listener added while an event dispatches, after the capture phase passed `root`, matches when it runs.
 */
export function addPartListener(
	root: Element,
	type: string,
	matches: (event: Event) => boolean,
	listener: EventListener,
	options?: AddEventListenerOptions,
): () => void {
	const once = options?.once;
	let matched: WeakMap<Event, boolean> | undefined;
	const match = (event: Event) => {
		(matched ??= new WeakMap()).set(event, matches(event));
	};
	const run = (event: Event) => {
		if (once) root.removeEventListener(type, match, true);
		if (matched?.get(event) ?? matches(event)) {
			listener(event);
		}
	};

	root.addEventListener(type, match, { capture: true, passive: true, signal: options?.signal });
	root.addEventListener(type, run, options);

	return () => {
		root.removeEventListener(type, match, true);
		root.removeEventListener(type, run, options);
	};
}
