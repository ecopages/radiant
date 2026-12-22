import { runBatch } from './runtime';

/**
 * Runs `write` and holds back every notification until it returns, so each signal it changed notifies once, with its
 * last value.
 *
 * Reads inside the batch see the new values at once, computed signals included.
 *
 * @remarks Only what runs before `write` returns is batched: after an `await`, writes notify one by one again. A nested
 * batch joins the outer one. If `write` throws, the changes it made are still delivered and the error is rethrown. A
 * signal over an external store (`fromExternalStore`) follows its store and is not held back.
 *
 * @returns What `write` returned.
 *
 * @example
 * ```ts
 * batch(() => {
 * 	for (const tick of ticks) price.set(tick);
 * });
 * ```
 */
export function batch<Result>(write: () => Result): Result {
	return runBatch(write);
}
