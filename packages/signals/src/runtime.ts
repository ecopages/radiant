import type { Computed } from './computed';
import type { DependencyNode, EffectScheduler, SignalEquals } from './types';

/**
 * Module-local ambient tracking. Do not put this on `globalThis` — duplicate
 * package copies each get their own recorder and break shared reactive graphs.
 */
let activeDependencyRecorder: ((dependency: DependencyNode) => void) | undefined;
let activeComputedSignal: Computed<any> | undefined;
let frozenWatcherDepth = 0;

export const defaultEquals: SignalEquals<unknown> = function (previousValue, nextValue) {
	return Object.is(previousValue, nextValue);
};

export const scheduleMicrotask: EffectScheduler = (run) => {
	queueMicrotask(run);
};

export function assertSignalAccessAllowed(): void {
	if (frozenWatcherDepth > 0) {
		throw new Error('Cannot read or write signals during a Watcher notification.');
	}
}

export function currentComputedSignal(): Computed<unknown> | null {
	return activeComputedSignal ?? null;
}

export function getActiveComputedSignal(): Computed<any> | undefined {
	return activeComputedSignal;
}

export function setActiveComputedSignal(nextSignal: Computed<any> | undefined): void {
	activeComputedSignal = nextSignal;
}

export function getActiveDependencyRecorder(): ((dependency: DependencyNode) => void) | undefined {
	return activeDependencyRecorder;
}

export function setActiveDependencyRecorder(nextRecorder: ((dependency: DependencyNode) => void) | undefined): void {
	activeDependencyRecorder = nextRecorder;
}

export function trackActiveDependency(dependency: DependencyNode): void {
	activeDependencyRecorder?.(dependency);
}

export function runWatcherNotify(callback: () => void): void {
	frozenWatcherDepth += 1;

	try {
		callback();
	} finally {
		frozenWatcherDepth -= 1;
	}
}

/** A signal whose notifications can wait for the end of a batch. */
export type BatchedSignal = { [DELIVER](): void };

/** Notifies a signal's watchers and subscribers of its current value. */
export const DELIVER = Symbol('deliver');

let batchDepth = 0;
let storeBatchDepth = 0;
let flushing = false;
const pendingSignals = new Set<BatchedSignal>();

/**
 * Queues `signal` for the end of the running batch, and returns `false` when it should notify now.
 *
 * @remarks A queued signal delivers the value it holds by then, so several writes notify once. A write to a signal
 * that is still queued while the queue drains stays queued. The batch a store opens for its own branch write holds
 * back store signals only, so another signal that a getter or a proxy writes meanwhile still notifies at once.
 */
export function deferNotification(signal: BatchedSignal, isStoreSignal: boolean): boolean {
	const batching = batchDepth > 0 || (isStoreSignal && storeBatchDepth > 0);
	if (!batching && (!flushing || !pendingSignals.has(signal))) return false;
	pendingSignals.add(signal);
	return true;
}

/** Runs `write` with the notifications of every signal held back until the outermost batch ends. */
export function runBatch<Result>(write: () => Result): Result {
	batchDepth += 1;
	return settleBatch(write, () => {
		batchDepth -= 1;
	});
}

/** Runs `write` with the notifications of store signals held back until every branch write is visible. */
export function batchStoreWrites(write: () => void): void {
	storeBatchDepth += 1;
	settleBatch(write, () => {
		storeBatchDepth -= 1;
	});
}

/**
 * @remarks Drains every pending notification even if a write or subscriber throws, so observers of other changed
 * values are not left stale. A batch that ends while the queue drains leaves its signals to that drain.
 */
function settleBatch<Result>(write: () => Result, close: () => void): Result {
	const errors: unknown[] = [];
	let result: Result | undefined;

	try {
		result = write();
	} catch (error) {
		errors.push(error);
	} finally {
		close();
	}

	if (batchDepth === 0 && storeBatchDepth === 0 && !flushing) {
		flushing = true;
		try {
			for (const signal of pendingSignals) {
				pendingSignals.delete(signal);
				try {
					signal[DELIVER]();
				} catch (error) {
					errors.push(error);
				}
			}
		} finally {
			flushing = false;
		}
	}

	if (errors.length === 1) throw errors[0];
	if (errors.length > 1) throw new AggregateError(errors, 'Multiple batched writes or notifications failed.');
	return result as Result;
}
