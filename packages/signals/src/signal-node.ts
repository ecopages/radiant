import { trackActiveDependency } from './runtime';
import {
	watched,
	unwatched,
	type DependencyNode,
	type Signal,
	type SignalOptions,
	type SignalSubscriber,
} from './types';

/**
 * Runs every task even when earlier ones throw, and returns what they threw.
 */
export function collectErrors(tasks: Iterable<() => void>): unknown[] {
	const errors: unknown[] = [];

	for (const task of tasks) {
		try {
			task();
		} catch (error) {
			errors.push(error);
		}
	}

	return errors;
}

/**
 * @remarks Holds the aggregates {@link throwCollected} produced and the library
 * still owns, so only those are flattened into a later one. {@link runUnwatchedHook}
 * removes one a hook rethrew, which then counts as that hook's own error.
 */
const collectedErrors = new WeakSet<object>();

/**
 * Throws the only error as is, or several as an `AggregateError` whose message
 * defaults to the unwatched-hook one.
 *
 * @remarks An `AggregateError` this function threw earlier, such as one from a
 * dependency's release, is flattened into the new one, so a failure is never
 * nested. One a hook threw itself, such as from a nested `unwatch` it ran, is
 * kept as an error of its own.
 */
export function throwCollected(errors: unknown[], message = 'Multiple unwatched hooks failed.'): void {
	if (errors.length === 1) {
		throw errors[0];
	}

	if (errors.length > 1) {
		const aggregate = new AggregateError(
			errors.flatMap((error) =>
				collectedErrors.has(error as object) ? (error as AggregateError).errors : [error],
			),
			message,
		);

		collectedErrors.add(aggregate);
		throw aggregate;
	}
}

function runUnwatchedHook(hook: () => void): void {
	try {
		hook();
	} catch (error) {
		collectedErrors.delete(error as object);
		throw error;
	}
}

/**
 * Shared signal implementation used by writable and computed signals.
 *
 * It centralizes subscriber delivery, monotonic versioning, and the low-level
 * watcher hooks consumed by `subtle.Watcher`.
 */
export abstract class SignalNode<Value> implements Signal<Value>, DependencyNode {
	/** The subscriber of a signal that has one, as most do; {@link SignalNode.subscribers} holds them once there are more. */
	private onlySubscriber: SignalSubscriber<Value> | undefined;
	private subscribers: Set<SignalSubscriber<Value>> | undefined;
	protected version = 0;
	/** Created with the first watcher: most signals are only subscribed to. */
	private watcherListeners: Set<() => void> | undefined;
	private readonly onWatched: ((this: Signal<Value>) => void) | undefined;
	private readonly onUnwatched: ((this: Signal<Value>) => void) | undefined;

	protected constructor(options: SignalOptions<Value> = {}) {
		this.onWatched = options[watched];
		this.onUnwatched = options[unwatched];
	}

	abstract get(): Value;
	abstract subscribe(notify: SignalSubscriber<Value>): () => void;

	/**
	 * Registers a watcher listener, running `watched` when it is the first.
	 *
	 * @remarks
	 * Adding is atomic: if `watched` or the first-watcher work throws, the listener
	 * is removed, `unwatched` is not called for this node (it never became watched),
	 * and the original error is rethrown. When this node's own `watched` hook
	 * throws, the work the first watcher started is also released, unless a
	 * listener was added meanwhile. An error thrown while releasing is dropped in favor of it.
	 *
	 * The returned unsubscriber always finishes releasing the node before it
	 * rethrows an error from a dependency's or this node's `unwatched` hook.
	 */
	public addWatcher(notify: () => void): () => void {
		const listeners = (this.watcherListeners ??= new Set());
		const wasEmpty = listeners.size === 0;
		listeners.add(notify);

		if (wasEmpty) {
			try {
				this.handleFirstWatcherAdded();
				this.onWatched?.call(this);
			} catch (error) {
				listeners.delete(notify);
				if (listeners.size === 0) {
					collectErrors([() => this.rollbackFirstWatcher()]);
				}
				throw error;
			}
		}

		return () => {
			if (!listeners.delete(notify)) {
				return;
			}

			if (listeners.size === 0) {
				throwCollected(
					collectErrors([
						() => this.handleLastWatcherRemoved(),
						() => runUnwatchedHook(() => this.onUnwatched?.call(this)),
					]),
				);
			}
		};
	}

	public getVersion(): number {
		return this.version;
	}

	public getWatcherCount(): number {
		return this.watcherListeners?.size ?? 0;
	}

	protected connectToActiveComputed(): void {
		trackActiveDependency(this);
	}

	protected handleFirstWatcherAdded(): void {}

	protected handleLastWatcherRemoved(): void {}

	/**
	 * Undoes {@link handleFirstWatcherAdded} after a failed first watch.
	 *
	 * @remarks An error from the release is dropped in favor of the one that
	 * failed the watch. Dependencies are released in the reverse of the order
	 * they were watched.
	 */
	protected rollbackFirstWatcher(): void {}

	protected hasSubscribers(): boolean {
		return this.subscribers ? this.subscribers.size > 0 : this.onlySubscriber !== undefined;
	}

	protected addSubscriber(notify: SignalSubscriber<Value>): void {
		if (this.subscribers) this.subscribers.add(notify);
		else if (this.onlySubscriber === undefined) this.onlySubscriber = notify;
		else if (this.onlySubscriber !== notify) {
			this.subscribers = new Set([this.onlySubscriber, notify]);
			this.onlySubscriber = undefined;
		}
	}

	/** Returns whether `notify` was subscribed. */
	protected removeSubscriber(notify: SignalSubscriber<Value>): boolean {
		if (this.subscribers) return this.subscribers.delete(notify);
		if (this.onlySubscriber !== notify) return false;
		this.onlySubscriber = undefined;
		return true;
	}

	/** @remarks A subscriber added while this runs is called too, as iterating a `Set` does. */
	protected publish(nextValue: Value): void {
		const only = this.onlySubscriber;

		if (only) {
			only(nextValue);
			if (this.onlySubscriber === only) return;
			if (this.onlySubscriber) {
				this.publish(nextValue);
				return;
			}
		}

		if (!this.subscribers) return;

		for (const subscriber of this.subscribers) {
			if (subscriber !== only) subscriber(nextValue);
		}
	}

	/** @remarks A single listener is called directly: its error is thrown as is, as collecting one would do. */
	protected notifyWatchers(): void {
		const listeners = this.watcherListeners;
		if (!listeners || listeners.size === 0) return;
		if (listeners.size === 1) {
			for (const listener of listeners) listener();
			return;
		}
		throwCollected(collectErrors(listeners), 'Multiple watcher notifications failed.');
	}
}

export function resolveSignalNode(signal: Signal<unknown>): SignalNode<unknown> {
	if (!(signal instanceof SignalNode)) {
		throw new TypeError('Expected a signal created by @ecopages/signals.');
	}

	return signal;
}
