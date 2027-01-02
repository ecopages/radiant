import {
	createSubscribableJsxValue,
	type JsxBindingSourceValue,
	type SubscribableJsxValueWithAccess,
} from '@ecopages/jsx';
import { Computed, State, untrack } from '@ecopages/signals';
import type { ReadonlyReactiveState } from './reactivity-contract';

/**
 * Adapts a host member {@link ReadonlyReactiveState} into the jsx binding shape.
 *
 * @remarks JSX member access delegates to `map`; replacing that method keeps both
 * member access and explicit projections tracked through the same computed value.
 * The separate module keeps JSX imports out of `reactive-host.ts`.
 */
export function adaptReactiveStateToJsxBinding<Value extends JsxBindingSourceValue>(
	state: ReadonlyReactiveState<Value>,
): SubscribableJsxValueWithAccess<Value> {
	const binding = createSubscribableJsxValue({
		getValue: () => state.get(),
		subscribe: (notify) => state.subscribe(notify),
	});
	return Object.assign(binding, {
		map: <Out extends JsxBindingSourceValue>(project: (value: Value) => Out) =>
			adaptReactiveStateToJsxBinding(projectReactiveState(state, project)),
	});
}

/**
 * @remarks The source may not track reads (a host binding notifies in the update cycle), so subscribers read a
 * computed over a snapshot that one shared source subscription keeps current while any subscriber is attached: a
 * change then projects once, however many subscribers the projection has. Without subscribers, `get` projects the
 * source directly, so a read never writes to a signal. The snapshot takes every value the source sends, as the source
 * already applied its own equality.
 */
function projectReactiveState<Value extends JsxBindingSourceValue, Out extends JsxBindingSourceValue>(
	state: ReadonlyReactiveState<Value>,
	project: (value: Value) => Out,
): ReadonlyReactiveState<Out> {
	const snapshot = new State(
		untrack(() => state.get()),
		{ equals: () => false },
	);
	const computed = new Computed(() => project(snapshot.get()));
	let subscribers = 0;
	let unsubscribeSource: (() => void) | undefined;
	const release = () => {
		subscribers -= 1;
		if (subscribers > 0) return;
		const unsubscribe = unsubscribeSource;
		unsubscribeSource = undefined;
		unsubscribe?.();
	};
	return {
		get: () => (subscribers > 0 ? computed.get() : project(state.get())),
		subscribe: (notify) => {
			if (subscribers === 0) {
				const unsubscribe = state.subscribe((value) => snapshot.set(value));
				try {
					snapshot.set(untrack(() => state.get()));
				} catch (error) {
					unsubscribe();
					throw error;
				}
				unsubscribeSource = unsubscribe;
			}
			subscribers += 1;
			let unsubscribeComputed: () => void;
			try {
				unsubscribeComputed = computed.subscribe(notify);
			} catch (error) {
				release();
				throw error;
			}
			let active = true;
			return () => {
				if (!active) return;
				active = false;
				unsubscribeComputed();
				release();
			};
		},
	};
}
