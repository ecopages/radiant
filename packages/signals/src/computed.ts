import {
	assertSignalAccessAllowed,
	currentComputedSignal,
	defaultEquals,
	getActiveComputedSignal,
	getActiveDependencyRecorder,
	setActiveComputedSignal,
	setActiveDependencyRecorder,
} from './runtime';
import { collectErrors, SignalNode, throwCollected } from './signal-node';
import type { ComputedCallback, DependencyNode, SignalEquals, SignalOptions, SignalSubscriber } from './types';

/**
 * What a computed keeps for a signal it read: the version it saw, and the unsubscriber while it is subscribed.
 *
 * @remarks A dependency keeps its link from one run to the next, so a subscription ended during a run is seen by it.
 */
type DependencyLink = { unsubscribe: (() => void) | undefined; version: number };

/** The dependencies of a computed that has not run yet. */
const NO_DEPENDENCIES: ReadonlyMap<DependencyNode, DependencyLink> = new Map();

const COMPUTED_NO_ERROR = Symbol.for('@ecopages/signals.computed-no-error');

/**
 * Lazily derived signal backed by other signals read during evaluation.
 *
 * Dependencies are discovered automatically every time the computation runs,
 * and the last successful value or thrown error is cached until one of those
 * dependencies changes.
 */
export class Computed<Value> extends SignalNode<Value> {
	private readonly compute: ComputedCallback<Value>;
	/** Created with the first watcher. */
	private dependencyWatcherUnsubscribers: Map<DependencyNode, () => void> | undefined;
	private readonly equals: SignalEquals<Value>;
	private dependencies: ReadonlyMap<DependencyNode, DependencyLink> = NO_DEPENDENCIES;
	private computing = false;
	private error: unknown = undefined;
	private hasError = false;
	private initialized = false;
	/** The version subscribers last received or subscribed at. A read can refresh the value before they are told. */
	private publishedVersion = 0;
	private stale = true;
	private value!: Value;

	/**
	 * Creates a lazily evaluated derived signal.
	 *
	 * The compute function only reruns when the cached dependency versions become
	 * stale, and the optional equality callback controls whether a recomputation
	 * publishes a new exposed value.
	 */
	constructor(compute: ComputedCallback<Value>, options: SignalOptions<Value> = {}) {
		super(options);
		this.compute = compute;
		this.equals = (options.equals ?? defaultEquals) as SignalEquals<Value>;
	}

	/**
	 * Returns the cached value, recomputing lazily when tracked dependencies have
	 * changed.
	 *
	 * If the latest evaluation threw, the cached error is rethrown until a
	 * dependency invalidates the computed signal.
	 */
	public get(): Value {
		assertSignalAccessAllowed();
		this.refreshIfNeeded();
		this.connectToActiveComputed();

		if (this.hasError) {
			throw this.error;
		}

		return this.value;
	}

	/**
	 * Subscribes to changes in the computed signal's exposed value.
	 *
	 * The first subscriber eagerly initializes dependency subscriptions so future
	 * source writes can invalidate and republish this computed signal.
	 */
	public subscribe(notify: SignalSubscriber<Value>): () => void {
		const wasEmpty = !this.hasSubscribers();
		this.addSubscriber(notify);

		if (wasEmpty) {
			try {
				this.refreshIfNeeded();
				this.publishedVersion = this.version;
				this.syncDependencySubscriptions();
			} catch (error) {
				this.removeSubscriber(notify);
				throw error;
			}
		}

		return () => {
			this.removeSubscriber(notify);

			if (!this.hasSubscribers()) {
				this.clearDependencySubscriptions();
			}
		};
	}

	private clearDependencySubscriptions(): void {
		for (const link of this.dependencies.values()) releaseLink(link);
	}

	private handleDependencyChange = () => {
		this.stale = true;

		if (!this.hasSubscribers()) {
			return;
		}

		this.refreshIfNeeded();

		if (this.version !== this.publishedVersion && !this.hasError) {
			this.publishedVersion = this.version;
			this.publish(this.value);
		}
	};

	/** Created with the first watcher. */
	private handleDependencyWatcherChange: (() => void) | undefined;

	private haveDependenciesChanged(): boolean {
		for (const [dependency, { version }] of this.dependencies) {
			dependency.get();

			if (dependency.getVersion() !== version) {
				return true;
			}
		}

		return false;
	}

	private recompute(): void {
		if (this.computing) {
			throw new Error('Cannot read a computed signal recursively.');
		}

		const previousActiveDependencyRecorder = getActiveDependencyRecorder();
		const previousActiveComputedSignal = getActiveComputedSignal();
		const previousValue = this.value;
		const previousError = this.error;
		const wasInitialized = this.initialized;
		let nextValue!: Value;
		const previousDependencies = this.dependencies;
		const nextDependencies = new Map<DependencyNode, DependencyLink>();
		let nextError: typeof COMPUTED_NO_ERROR | unknown = COMPUTED_NO_ERROR;

		this.computing = true;

		try {
			setActiveComputedSignal(this);
			setActiveDependencyRecorder((dependency) => {
				const version = dependency.getVersion();
				const link = previousDependencies.get(dependency) ?? { unsubscribe: undefined, version };
				link.version = version;
				nextDependencies.set(dependency, link);
			});
			nextValue = this.compute.call(this);
		} catch (error) {
			nextError = error;
		} finally {
			setActiveComputedSignal(previousActiveComputedSignal);
			setActiveDependencyRecorder(previousActiveDependencyRecorder);
			this.computing = false;
		}

		this.dependencies = nextDependencies;
		for (const [dependency, link] of previousDependencies) {
			if (!nextDependencies.has(dependency)) releaseLink(link);
		}
		this.stale = false;
		const hasChanged =
			!wasInitialized ||
			(nextError === COMPUTED_NO_ERROR
				? this.hasError || !this.equals.call(this, previousValue, nextValue)
				: !this.hasError || previousError !== nextError);

		if (nextError === COMPUTED_NO_ERROR) {
			this.value = nextValue;
			this.error = undefined;
			this.hasError = false;
		} else {
			this.error = nextError;
			this.hasError = true;
		}

		this.initialized = true;

		if (hasChanged) {
			this.version += 1;
		}

		if (this.hasSubscribers()) {
			this.syncDependencySubscriptions();
		}

		if (this.getWatcherCount() > 0) {
			try {
				this.syncDependencyWatcherSubscriptions();
			} catch (error) {
				this.stale = true;
				throw error;
			}
		}
	}

	private refreshIfNeeded(): void {
		if (!this.initialized || this.stale || this.haveDependenciesChanged()) {
			this.recompute();
		}
	}

	/**
	 * Subscribes to the dependencies that are not subscribed to yet.
	 *
	 * @remarks Subscribing can run this computed again, as an external store does when it leaves its server snapshot.
	 * That run subscribes to its own dependencies, so this one stops, and gives up a subscription nobody holds.
	 */
	private syncDependencySubscriptions(): void {
		const { dependencies } = this;

		for (const [dependency, link] of dependencies) {
			if (link.unsubscribe) continue;

			const unsubscribe = dependency.subscribe(this.handleDependencyChange);

			if (this.hasSubscribers() && this.dependencies.get(dependency) === link) link.unsubscribe = unsubscribe;
			else unsubscribe();

			if (this.dependencies !== dependencies) return;
		}
	}

	/**
	 * Brings the dependency watchers in line with the current dependencies.
	 *
	 * @remarks
	 * If a dependency's `watched` hook throws, the dependencies added by this
	 * call are released in reverse order and the error is rethrown, so a failed
	 * first watch leaves nothing subscribed. Dependencies dropped by this call
	 * are released first and stay released; an error from their `unwatched` hooks
	 * is rethrown once the new dependencies are watched, and dropped if a `watched`
	 * hook throws, in favor of that error. A recompute that fails here leaves the
	 * computed stale, so the next read recomputes and retries the sync.
	 */
	private syncDependencyWatcherSubscriptions(): void {
		const unsubscribers = (this.dependencyWatcherUnsubscribers ??= new Map());
		const notify = (this.handleDependencyWatcherChange ??= () => {
			this.stale = true;
			this.notifyWatchers();
		});
		const dropped: (() => void)[] = [];

		for (const [dependency, unsubscribe] of unsubscribers) {
			if (this.dependencies.has(dependency)) {
				continue;
			}

			dropped.push(unsubscribe);
			unsubscribers.delete(dependency);
		}

		const droppedErrors = collectErrors(dropped);
		const added: (() => void)[] = [];

		try {
			for (const dependency of this.dependencies.keys()) {
				if (unsubscribers.has(dependency)) {
					continue;
				}

				const unsubscribe = dependency.addWatcher(notify);

				unsubscribers.set(dependency, unsubscribe);
				added.push(() => {
					unsubscribers.delete(dependency);
					unsubscribe();
				});
			}
		} catch (error) {
			collectErrors(added.reverse());
			throw error;
		}

		throwCollected(droppedErrors);
	}

	protected override handleFirstWatcherAdded(): void {
		this.refreshIfNeeded();
		this.syncDependencyWatcherSubscriptions();
	}

	private takeDependencyWatchers(): (() => void)[] {
		const unsubscribers = [...(this.dependencyWatcherUnsubscribers?.values() ?? [])];

		this.dependencyWatcherUnsubscribers?.clear();
		return unsubscribers;
	}

	protected override handleLastWatcherRemoved(): void {
		throwCollected(collectErrors(this.takeDependencyWatchers()));
	}

	protected override rollbackFirstWatcher(): void {
		collectErrors(this.takeDependencyWatchers().reverse());
	}
}

function releaseLink(link: DependencyLink): void {
	const { unsubscribe } = link;
	link.unsubscribe = undefined;
	unsubscribe?.();
}

/**
 * Creates a computed signal.
 *
 * This is equivalent to `new Computed(...)` and can be convenient in codebases
 * that prefer functional construction over classes.
 */
export function computed<Value>(
	computeValue: ComputedCallback<Value>,
	options?: SignalOptions<Value>,
): Computed<Value> {
	return new Computed(computeValue, options);
}

/**
 * Returns the computed signal currently being evaluated, if any.
 *
 * This is mainly useful inside advanced derived helpers that need access to
 * the active computed during dependency discovery.
 */
export function currentComputed(): Computed<unknown> | null {
	return currentComputedSignal();
}
