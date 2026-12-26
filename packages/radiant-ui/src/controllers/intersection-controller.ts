import { isServer } from '@ecopages/radiant/is-server';
import { bindController, type Controller, type ControllerHost } from './controller';

/** The elements, callback and observer options of an `IntersectionController`. */
export type IntersectionControllerConfig = {
	/** Resolved on every `attach()`; `null` entries are skipped. */
	getTargets: () => ReadonlyArray<Element | null>;
	/**
	 * Runs after each report of the browser, the first one included, changed or not. `entries` are those of the
	 * report, and none where there is no `IntersectionObserver`.
	 */
	onChange: (intersecting: boolean, entries: IntersectionObserverEntry[]) => void;
	/**
	 * Read on every `attach()`; other `root`, `rootMargin`, `scrollMargin` or `threshold` make a new observer.
	 * `scrollMargin` grows the clip of scrolling ancestors, which `rootMargin` does not, in browsers that support it.
	 */
	getOptions?: () => IntersectionObserverInit & { scrollMargin?: string };
};

/**
 * Tells whether any of a set of elements is in view: neither scrolled away, clipped nor without a box.
 *
 * @remarks
 * `intersecting` means that at least one target is. It is false until the browser's first report, which follows
 * `attach()` and always reaches `onChange`, and false with no targets. Where there is no `IntersectionObserver`,
 * everything counts as in view: `attach()` calls `onChange(true, [])` itself. An element hidden by `visibility` or
 * `opacity` still counts, and so does a page in a background tab.
 *
 * `attach()` reads `getTargets` and `getOptions` again. When either changed it observes anew, which reports again;
 * a target that stays keeps its state until then. An `attach()` that finds no targets calls `onChange(false, [])`
 * if `intersecting` was true. `destroy()` calls nothing. On the server `attach()` does nothing.
 *
 * @example
 * ```ts
 * createIntersectionController(this, {
 *   getTargets: () => [this],
 *   onChange: (intersecting) => (intersecting ? this.play() : this.pause()),
 * });
 * ```
 */
export class IntersectionController implements Controller {
	private observer: IntersectionObserver | null = null;
	private readonly targets = new Map<Element, boolean>();
	private options: unknown[] = [];

	constructor(private readonly config: IntersectionControllerConfig) {}

	get intersecting(): boolean {
		return [...this.targets.values()].includes(true);
	}

	attach(): void {
		if (isServer) {
			return;
		}
		const next = new Set(this.config.getTargets().filter((target) => target !== null));
		const init = this.config.getOptions?.();
		const options = [init?.root, init?.rootMargin, init?.scrollMargin, String(init?.threshold)];
		if (this.observes(next, options)) {
			return;
		}
		const previous = new Map(this.targets);
		const wasIntersecting = this.intersecting;
		this.destroy();
		if (next.size === 0) {
			if (wasIntersecting) {
				this.config.onChange(false, []);
			}
			return;
		}
		this.options = options;
		if (typeof IntersectionObserver === 'undefined') {
			next.forEach((target) => this.targets.set(target, true));
			this.config.onChange(true, []);
			return;
		}
		this.observer = new IntersectionObserver((entries) => this.report(entries), init);
		for (const target of next) {
			this.targets.set(target, previous.get(target) ?? false);
			this.observer.observe(target);
		}
	}

	private observes(targets: Set<Element>, options: unknown[]): boolean {
		return (
			targets.size === this.targets.size &&
			[...targets].every((target) => this.targets.has(target)) &&
			(targets.size === 0 || options.every((value, index) => value === this.options[index]))
		);
	}

	destroy(): void {
		this.observer?.disconnect();
		this.observer = null;
		this.targets.clear();
	}

	private report(entries: IntersectionObserverEntry[]): void {
		for (const { target, isIntersecting } of entries) {
			this.targets.set(target, isIntersecting);
		}
		this.config.onChange(this.intersecting, entries);
	}
}

/**
 * Creates an `IntersectionController` that attaches when `host` connects and is destroyed when it disconnects.
 *
 * @example
 * ```ts
 * // in a RadiantElement subclass
 * private readonly view = createIntersectionController(this, {
 *   getTargets: () => [this],
 *   onChange: (intersecting) => this.toggleAttribute('data-in-view', intersecting),
 * });
 * ```
 */
export function createIntersectionController(
	host: ControllerHost,
	config: IntersectionControllerConfig,
): IntersectionController {
	return bindController(host, new IntersectionController(config));
}
