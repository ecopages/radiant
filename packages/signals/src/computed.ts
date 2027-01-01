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
 * What a computed keeps for a signal it read: the signal, the version it saw, and the unsubscriber while it is
 * subscribed.
 *
 * @remarks A dependency keeps its link from one run to the next, so a subscription ended during a run is seen by it.
 */
type DependencyLink = {
	readonly dependency: DependencyNode;
	unsubscribe: (() => void) | undefined;
	version: number;
	seenGeneration: number;
};

/** The dependencies of a computed that has read none, shared so that creating one allocates nothing. Never written. */
const NO_DEPENDENCIES = new Map<DependencyNode, DependencyLink>();
const NO_READ_ORDER: DependencyLink[] = [];

const COMPUTED_NO_ERROR = Symbol.for('@ecopages/signals.computed-no-error');

/**
 * Lazily derived signal backed by other signals read during evaluation.
 *
 * Dependencies are discovered automatically every time the computation runs,
 * and the last successful value or thrown error is cached until one of those
 * dependencies changes.
 */
export class Computed<Value> extends SignalNode<Value> {
	/** One recorder for every computed, so that none holds a function of its own. */
	private static readonly recordActive = (dependency: DependencyNode): void => {
		(getActiveComputedSignal() as Computed<unknown>).record(dependency);
	};

	private readonly compute: ComputedCallback<Value>;
	/** Created with the first watcher. */
	private dependencyWatcherUnsubscribers: Map<DependencyNode, () => void> | undefined;
	private readonly equals: SignalEquals<Value>;
	private dependencies = NO_DEPENDENCIES;
	/**
	 * Incremented on every recomputation and recorded on each dependency link the run reads.
	 *
	 * @remarks Lets a stable dependency set reuse its existing links and skip rebuilding the map.
	 */
	private dependencyGeneration = 0;
	private dependenciesSynced = false;
	private recordedDependencyCount = 0;
	/**
	 * The links of the last run in the order it read them, overwritten in place by the next one.
	 *
	 * @remarks {@link haveDependenciesChanged} stops at the first change, so a guard must stay ahead of what it guards.
	 */
	private readOrder: DependencyLink[] = NO_READ_ORDER;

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

	/**
	 * @remarks Marks the subscriptions out of date after releasing them, as an unsubscriber that subscribes this computed
	 * again would otherwise leave it marked as synced while the rest are still being released.
	 */
	private clearDependencySubscriptions(): void {
		try {
			for (const link of this.dependencies.values()) releaseLink(link);
		} finally {
			this.dependenciesSynced = false;
		}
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
		for (const { dependency, version } of this.readOrder) {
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
		const previousDependencyCount = this.dependencies.size;
		const generation = ++this.dependencyGeneration;
		let nextValue!: Value;
		let nextError: typeof COMPUTED_NO_ERROR | unknown = COMPUTED_NO_ERROR;

		this.computing = true;
		this.recordedDependencyCount = 0;

		try {
			setActiveComputedSignal(this);
			setActiveDependencyRecorder(Computed.recordActive);
			nextValue = this.compute.call(this);
		} catch (error) {
			nextError = error;
		} finally {
			setActiveComputedSignal(previousActiveComputedSignal);
			setActiveDependencyRecorder(previousActiveDependencyRecorder);
			this.computing = false;
		}

		const dependenciesChanged = this.updateDependencies(previousDependencyCount, generation);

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

		if (this.hasSubscribers() && (dependenciesChanged || !this.dependenciesSynced)) {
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

	/** Notes that the running computation read `dependency`. */
	private record(dependency: DependencyNode): void {
		const version = dependency.getVersion();
		const expected = this.readOrder[this.recordedDependencyCount];

		if (
			expected !== undefined &&
			expected.dependency === dependency &&
			expected.seenGeneration !== this.dependencyGeneration
		) {
			expected.version = version;
			expected.seenGeneration = this.dependencyGeneration;
			this.recordedDependencyCount += 1;
			return;
		}

		const link = this.dependencies.get(dependency);

		if (link) {
			link.version = version;

			if (link.seenGeneration !== this.dependencyGeneration) {
				link.seenGeneration = this.dependencyGeneration;
				this.readOrder[this.recordedDependencyCount++] = link;
			}

			return;
		}

		if (this.dependencies === NO_DEPENDENCIES) {
			this.dependencies = new Map();
			this.readOrder = [];
		}

		const added = { dependency, unsubscribe: undefined, version, seenGeneration: this.dependencyGeneration };

		this.dependencies.set(dependency, added);

		this.readOrder[this.recordedDependencyCount++] = added;
	}

	/**
	 * Drops the links the last run did not read.
	 *
	 * @returns Whether the set of dependencies changed.
	 * @remarks Marks the subscriptions out of date before releasing any, so an unsubscriber that throws still leaves
	 * the next run to subscribe to what was added.
	 */
	private updateDependencies(previousCount: number, generation: number): boolean {
		const dependenciesChanged =
			this.recordedDependencyCount > previousCount || this.recordedDependencyCount !== this.dependencies.size;

		if (dependenciesChanged) {
			this.dependenciesSynced = false;
		}

		if (previousCount !== this.recordedDependencyCount || this.readOrder.length !== this.recordedDependencyCount) {
			this.readOrder = this.readOrder.slice(0, this.recordedDependencyCount);
		}

		if (this.recordedDependencyCount === this.dependencies.size) {
			return dependenciesChanged;
		}

		const removed: DependencyLink[] = [];

		for (const [dependency, link] of this.dependencies) {
			if (link.seenGeneration !== generation) {
				this.dependencies.delete(dependency);
				removed.push(link);
			}
		}

		for (const link of removed) {
			releaseLink(link);
		}

		return dependenciesChanged;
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
		const generation = this.dependencyGeneration;

		for (const link of this.readOrder) {
			const { dependency } = link;

			if (this.dependencyGeneration !== generation) return;
			if (link.unsubscribe) continue;

			const unsubscribe = dependency.subscribe(this.handleDependencyChange);

			if (this.hasSubscribers() && this.dependencies.get(dependency) === link) {
				link.unsubscribe = unsubscribe;
			} else {
				unsubscribe();
			}

			if (this.dependencyGeneration !== generation) return;
		}

		this.dependenciesSynced = this.hasSubscribers() && !this.computing;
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
			for (const { dependency } of this.readOrder) {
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
