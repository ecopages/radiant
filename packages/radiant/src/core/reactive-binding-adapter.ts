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
 * @remarks A `State` is read directly by the projected computed. Any other source may not track reads,
 * so subscribers read a computed over a snapshot that the source subscription keeps current. Without
 * subscribers, `get` projects the source directly, so a read never writes to a signal. The snapshot takes every
 * value the source sends, as the source already applied its own equality.
 */
function projectReactiveState<Value extends JsxBindingSourceValue, Out extends JsxBindingSourceValue>(
	state: ReadonlyReactiveState<Value>,
	project: (value: Value) => Out,
): ReadonlyReactiveState<Out> {
	if (state instanceof State) {
		return projectTrackedState(state, project);
	}

	const snapshot = new State(
		untrack(() => state.get()),
		{ equals: () => false },
	);
	const computed = new Computed(() => project(snapshot.get()));
	let subscribers = 0;
	return {
		get: () => (subscribers > 0 ? computed.get() : project(state.get())),
		subscribe: (notify) => {
			const unsubscribeSource = state.subscribe((value) => snapshot.set(value));
			try {
				snapshot.set(untrack(() => state.get()));
				const unsubscribeComputed = computed.subscribe(notify);
				subscribers += 1;
				return () => {
					subscribers -= 1;
					unsubscribeComputed();
					unsubscribeSource();
				};
			} catch (error) {
				unsubscribeSource();
				throw error;
			}
		},
	};
}

function projectTrackedState<Value extends JsxBindingSourceValue, Out extends JsxBindingSourceValue>(
	state: State<Value>,
	project: (value: Value) => Out,
): ReadonlyReactiveState<Out> {
	const computed = new Computed(() => project(state.get()));
	let subscribers = 0;
	return {
		get: () => (subscribers > 0 ? computed.get() : project(state.get())),
		subscribe: (notify) => {
			subscribers += 1;
			try {
				const unsubscribe = computed.subscribe(notify);
				let active = true;
				return () => {
					if (!active) {
						return;
					}
					active = false;
					subscribers -= 1;
					unsubscribe();
				};
			} catch (error) {
				subscribers -= 1;
				throw error;
			}
		},
	};
}
