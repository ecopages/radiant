import type { FormDriver } from './form-driver';
import type { FormStateFocusSource, FormStateStore, FormStateValidateResult, NativeValidity } from './form-state-store';
import { isSameValue } from './same-value';
import type { FieldError, FieldRegistration, FieldRegistrationHandle, FieldValues, RegisterOptions } from './types';

type BoundField = {
	registration: FieldRegistration;
	/** The path the control is bound to; it changes on rename. */
	name: string;
	live: boolean;
	/** The store value at `name` the last time this driver looked. */
	lastSeen?: unknown;
	/** What the control read right after this driver last synchronised it with the store. */
	baseline?: unknown;
	/** True while this driver writes the control, so events that write raises are not user changes. */
	writing?: boolean;
	/**
	 * The fact last reported for this control, so a repeated event reports nothing new. `undefined` until reported, and
	 * only a control that has reported has a fact to withdraw when it leaves its path.
	 */
	lastFact?: NativeValidity | null;
	/** Counts the visits reported for this control, so a blur can tell the visit it closes from a later one. */
	visits: number;
};

/**
 * Bridges a host {@link FormStateStore} to the form's controls. It owns control
 * registration, the control value bridge and native validity, and keeps no
 * touched, dirty or submitted state: the store owns validation timing, field
 * state and which errors show.
 *
 * @remarks Field `rules`, `resolver`, `defaultValue`, `defaultValues`, `mode` and
 * `revalidate-mode` are ignored here. Native validity is pushed to the store with
 * `reportNative` whenever a control's value or presence changes. The store
 * subscription lives only while the driver has a listener, so a disconnected form
 * does not keep the host store alive.
 */
export class InjectedFormDriver implements FormDriver {
	private readonly fields = new Map<string, BoundField>();
	private readonly pendingFactReports = new Set<BoundField>();
	private readonly withdrawnPaths = new Set<string>();
	private reportQueued = false;
	private readonly listeners = new Set<() => void>();
	private revision = 0;
	private unsubscribeStore: (() => void) | undefined;
	private resetTimer: ReturnType<typeof setTimeout> | undefined;

	constructor(private readonly state: FormStateStore) {}

	get store(): FormStateStore {
		return this.state;
	}

	get errors(): Partial<Record<string, FieldError>> {
		return this.state.getSnapshot().errors;
	}

	get warnings(): Partial<Record<string, FieldError>> {
		return this.state.getSnapshot().warnings;
	}

	getRevision(): number {
		return this.revision;
	}

	subscribe(listener: () => void): () => void {
		if (this.listeners.size === 0) {
			this.unsubscribeStore = this.state.subscribe(() => {
				this.syncControls();
				this.bump();
			});
			this.syncControls();
		}
		this.listeners.add(listener);
		return () => {
			this.listeners.delete(listener);
			if (this.listeners.size === 0) {
				this.unsubscribeStore?.();
				this.unsubscribeStore = undefined;
			}
		};
	}

	private bump(): void {
		this.revision += 1;
		for (const listener of [...this.listeners]) {
			listener();
		}
	}

	/**
	 * Write a path's store value into its control, but only when the store value
	 * changed since this driver last saw it (or `force` is set, as on reset).
	 * A forced pass reports every control's fact again, because a reset clears the
	 * facts the store holds.
	 *
	 * @remarks Comparing with the last seen store value, not only with the control,
	 * keeps an unrelated store notification, such as a `setErrors` call or another
	 * field's validation, from reverting input a control holds but has not yet
	 * committed. A control's own write reaches the store and then equals the store
	 * value, so it is never echoed back.
	 */
	private syncControls(force = false): void {
		for (const [name, entry] of this.fields) {
			const next = this.state.getValue(name);
			const changed = !isSameValue(next, entry.lastSeen);
			entry.lastSeen = next;
			if (force) {
				entry.lastFact = undefined;
			}
			if (!force && !changed) {
				continue;
			}
			const held = entry.registration.getValue();
			let unreported = force;
			if (isSameValue(next, held)) {
				unreported ||= !isSameValue(held, entry.baseline);
				entry.baseline = held;
			} else {
				this.writeToControl(entry, next);
				unreported = true;
			}
			if (unreported) {
				this.scheduleFactReport(entry);
			}
		}
	}

	/**
	 * Report a control's fact when it is seeded and whenever the store's value at its
	 * path changes, whether or not the control had to be written.
	 *
	 * @remarks A store write is not a user change, and an untouched control has never
	 * reported, so nothing else tells the store what the control says about the value
	 * it holds: `setValue('email', 'not-an-email')` would otherwise leave
	 * `typeMismatch` unreported. The report runs after the notification that wrote
	 * the control, not inside it, and one call carries every fact queued meanwhile. A
	 * control that was removed or renamed in the meantime is skipped.
	 */
	private scheduleFactReport(entry: BoundField): void {
		this.pendingFactReports.add(entry);
		this.queueReport();
	}

	/**
	 * Withdraw the fact at a path whose control left it, unless another live control
	 * is bound there when the report runs.
	 *
	 * @remarks A control that never reported withdraws nothing, so a control that cannot
	 * be read never clears a fact the host reported for its path. The check runs at flush
	 * time so a row that moves, which leaves one path and arrives at another in the same
	 * task, does not withdraw the fact of the control that took its place.
	 */
	private scheduleWithdrawal(entry: BoundField, path: string): void {
		if (entry.lastFact === undefined) {
			return;
		}
		this.withdrawnPaths.add(path);
		this.queueReport();
	}

	private queueReport(): void {
		if (this.reportQueued) {
			return;
		}
		this.reportQueued = true;
		queueMicrotask(() => {
			this.reportQueued = false;
			const entries = [...this.pendingFactReports];
			const withdrawn = [...this.withdrawnPaths];
			this.withdrawnPaths.clear();
			this.pendingFactReports.clear();
			try {
				const facts: Record<string, NativeValidity | null> = {};
				for (const path of withdrawn) {
					if (!this.fields.has(path)) {
						facts[path] = null;
					}
				}
				for (const entry of entries) {
					if (entry.live && this.fields.get(entry.name) === entry) {
						try {
							const fact = this.remembered(entry);
							if (fact !== undefined) {
								facts[entry.name] = fact;
							}
						} catch (error) {
							reportError(error);
						}
					}
				}
				if (Object.keys(facts).length > 0) {
					this.state.reportNative(facts);
				}
			} catch (error) {
				reportError(error);
			}
		});
	}

	getRegisteredFieldNames(): string[] {
		return Array.from(this.fields.keys());
	}

	register(registration: FieldRegistration): FieldRegistrationHandle {
		const entry: BoundField = { registration, name: registration.name, live: true, visits: 0 };
		this.fields.set(entry.name, entry);
		this.seed(entry);
		return {
			rename: (name) => this.renameEntry(entry, name),
			unregister: () => this.removeEntry(entry),
			refresh: () => this.refreshEntry(entry),
		};
	}

	/**
	 * Write the store's value at the entry's path into its control, even when the store holds nothing, unless the
	 * visitor edited the control before the form wrote it: then the control's value is published instead.
	 */
	private seed(entry: BoundField): void {
		if (entry.registration.getEdited?.()) {
			const value = this.state.getValue(entry.name);
			entry.lastSeen = value;
			this.adopt(entry, value);
			return;
		}
		this.seedFromStore(entry);
	}

	/** Write the store's value at the entry's path into its control, even when the store holds nothing. */
	private seedFromStore(entry: BoundField): void {
		const value = this.state.getValue(entry.name);
		entry.lastSeen = value;
		this.writeToControl(entry, value);
		this.scheduleFactReport(entry);
	}

	/**
	 * Publish what the visitor typed into a control before it registered, as a user change.
	 *
	 * @remarks A value the store already holds writes nothing and marks nothing changed, as a change event for it
	 * would not. A store that rejects the write is reported with `reportError` and the control keeps its text, so the
	 * next change retries.
	 */
	private adopt(entry: BoundField, stored: unknown): void {
		const held = entry.registration.getValue();
		if (isSameValue(held, stored)) {
			entry.baseline = held;
			this.scheduleFactReport(entry);
			return;
		}
		try {
			this.pushUserChange(entry.name, entry);
		} catch (error) {
			reportError(error);
		}
	}

	/**
	 * Write `value` into a control and take its read-back as the baseline.
	 *
	 * @remarks A control does not always read back what it was given: an empty text
	 * input reads `''` after it is given `undefined`. Taking the read-back is how
	 * the driver tells a control the user changed from one it only synchronised.
	 */
	private writeToControl(entry: BoundField, value: unknown): void {
		entry.writing = true;
		try {
			entry.registration.setValue(value);
		} finally {
			entry.writing = false;
		}
		entry.baseline = entry.registration.getValue();
	}

	/** Seed a control that appeared after its registration, and report its fact. */
	private refreshEntry(entry: BoundField): void {
		if (entry.live) {
			this.seed(entry);
		}
	}

	private removeEntry(entry: BoundField): void {
		if (!entry.live) {
			return;
		}
		entry.live = false;
		if (this.fields.get(entry.name) === entry) {
			this.fields.delete(entry.name);
		}
		this.scheduleWithdrawal(entry, entry.name);
		this.bump();
	}

	/**
	 * @remarks The store owns values, so a rename never writes one: the control is
	 * rebound to the new path and seeded from the store, even when the store holds
	 * nothing there, and even when the visitor edited it before the form wrote it.
	 * Deleting the old path is the host's decision.
	 */
	private renameEntry(entry: BoundField, to: string): void {
		if (!entry.live || entry.name === to) {
			return;
		}
		const from = entry.name;
		if (this.fields.get(from) === entry) {
			this.fields.delete(from);
		}
		entry.name = to;
		this.fields.set(to, entry);
		this.scheduleWithdrawal(entry, from);
		entry.lastFact = undefined;
		this.seedFromStore(entry);
		this.bump();
	}

	updateFieldOptions(_name: string, _options: RegisterOptions): void {}

	/** The store decides which errors show, so every error in the snapshot is presented. */
	shouldDisplayFieldError(name: string): boolean {
		return Object.hasOwn(this.errors, name);
	}

	/**
	 * The control's validity as a fact, `null` when it reports valid, or `undefined` when it cannot say, and nothing
	 * is reported for it.
	 *
	 * @remarks Reads `validity` data only; it never calls `checkValidity()`, which
	 * fires an `invalid` event.
	 */
	private factOf(entry: BoundField): NativeValidity | null | undefined {
		return entry.registration.getValidity?.();
	}

	/**
	 * The current fact of every registered control that can say, `null` for a valid one.
	 *
	 * @remarks A control whose validity read throws is reported with `reportError` and
	 * left out, so it does not hold back the other facts.
	 */
	private factsOfAll(): Record<string, NativeValidity | null> {
		const facts: Record<string, NativeValidity | null> = {};
		for (const [name, entry] of this.fields) {
			try {
				const fact = this.remembered(entry);
				if (fact !== undefined) {
					facts[name] = fact;
				}
			} catch (error) {
				reportError(error);
			}
		}
		return facts;
	}

	/** Whether the user changed a control since the driver last synchronised it. */
	private isChanged(entry: BoundField): boolean {
		return !entry.writing && !isSameValue(entry.registration.getValue(), entry.baseline);
	}

	/** Write a control's value into the store and take it as the new baseline. */
	private writeControlValue(name: string, entry: BoundField): void {
		const value = entry.registration.getValue();
		const previous = entry.baseline;
		entry.baseline = value;
		try {
			this.state.setValue(name, value);
		} catch (error) {
			entry.baseline = previous;
			throw error;
		}
	}

	/**
	 * Write a control the user changed, then report its fact for the value it holds.
	 *
	 * @remarks A report the store rejects goes to `reportError`, so the write that
	 * already landed is not undone and a following `blur` still runs.
	 */
	private pushUserChange(name: string, entry: BoundField): void {
		this.writeControlValue(name, entry);
		this.reportFactSafely(name, entry);
	}

	/**
	 * Read a control's fact and note it as the one the store holds.
	 *
	 * @remarks A control that cannot say keeps the note of what it reported before, as the store still holds that.
	 */
	private remembered(entry: BoundField): NativeValidity | null | undefined {
		const fact = this.factOf(entry);
		if (fact !== undefined) {
			entry.lastFact = fact;
		}
		return fact;
	}

	/**
	 * Read a control's fact without letting a throwing validity read escape.
	 *
	 * @remarks The one guarded read behind every report that is not a batch: a throw goes to
	 * `reportError` and yields `undefined`, as does a control that cannot say, so nothing is
	 * reported for that control.
	 */
	private readFactSafely(entry: BoundField): NativeValidity | null | undefined {
		try {
			return this.factOf(entry);
		} catch (error) {
			reportError(error);
			return undefined;
		}
	}

	/** Report one control's fact; a read or a report that throws goes to `reportError`. */
	private reportFactSafely(name: string, entry: BoundField, fact = this.readFactSafely(entry)): void {
		if (fact === undefined) {
			return;
		}
		entry.lastFact = fact;
		try {
			this.state.reportNative({ [name]: fact });
		} catch (error) {
			reportError(error);
		}
	}

	/**
	 * Write every control the user changed into the store, then report every
	 * control's fact, as submit needs.
	 *
	 * @remarks The comparison is with the control's own baseline, not with the
	 * store, so a sync writes only what the user changed. Comparing with the store
	 * would write an untouched empty text input, which reads `''`, over a store
	 * value of `undefined`, marking it dirty and dropping its server error.
	 */
	sync(): void {
		for (const [name, entry] of this.fields) {
			if (this.isChanged(entry)) {
				this.writeControlValue(name, entry);
			}
		}
		this.state.reportNative(this.factsOfAll());
	}

	/**
	 * @remarks A change event for a value the store already holds writes nothing, so one
	 * toggle that fires `input` and `change` is one write and one validation. It still
	 * reports the control's fact when that changed, because a control can become valid or
	 * invalid without its value moving.
	 */
	async handleFieldChange(name: string): Promise<void> {
		const entry = this.fields.get(name);
		if (!entry || entry.writing) {
			return;
		}
		if (this.isChanged(entry)) {
			this.pushUserChange(name, entry);
			this.bump();
		} else {
			const fact = this.readFactSafely(entry);
			if (fact !== undefined && (entry.lastFact === undefined || !isSameValue(fact, entry.lastFact))) {
				this.reportFactSafely(name, entry, fact);
			}
		}
	}

	/** @remarks Sync, so the focus of the next field reaches the store right after the blur of the one before. */
	handleFieldFocus(name: string, source: FormStateFocusSource): void {
		const entry = this.fields.get(name);
		if (entry) {
			entry.visits += 1;
			this.state.focus(name, { source });
		}
	}

	/**
	 * @remarks Reports only while the store holds the visit under `name`: a reset or a row removal can end it while
	 * the control keeps focus, and a store that follows a row's rename holds it under the key the form resolved. The gate is read again after the
	 * write that syncs the value, which a subscriber may answer by resetting the store, removing the row, renaming
	 * controls onto this path, or ending the visit and focusing the control again: a visit of another control, or a
	 * new one of this control, is not the one this blur closes.
	 */
	async handleFieldBlur(name: string): Promise<void> {
		const entry = this.fields.get(name);
		if (!entry || this.state.getFocusedPath() !== name) {
			return;
		}
		const visit = entry.visits;
		if (this.isChanged(entry)) {
			this.pushUserChange(name, entry);
			if (this.fields.get(name) !== entry || entry.visits !== visit || this.state.getFocusedPath() !== name) {
				return;
			}
		}
		this.state.blur(name);
		this.bump();
	}

	/**
	 * Validate through the store; the form calls {@link InjectedFormDriver.sync} first.
	 *
	 * @remarks The store's outcome decides: `passed` calls `onValid`, `invalid` calls
	 * `onInvalid` with the snapshot's errors, and `overtaken` ends the submission without
	 * either, since a newer write superseded the check and the user submits again.
	 */
	async handleSubmit(
		onValid: (values: FieldValues) => void | Promise<void>,
		onInvalid?: (errors: Partial<Record<string, FieldError>>, error?: unknown) => void,
	): Promise<void> {
		let result: FormStateValidateResult;
		try {
			result = await this.state.validate();
		} catch (error) {
			this.bump();
			onInvalid?.(this.state.getSnapshot().errors, error);
			return;
		}
		this.bump();
		const snapshot = this.state.getSnapshot();
		if (result.outcome === 'passed') {
			await onValid(snapshot.values);
		} else if (result.outcome === 'invalid') {
			onInvalid?.(snapshot.errors);
		}
	}

	/**
	 * Cancel pending writes; call before leaving the store.
	 */
	dispose(): void {
		clearTimeout(this.resetTimer);
		this.pendingFactReports.clear();
		this.withdrawnPaths.clear();
	}

	/**
	 * Reset the store and rewrite the controls from it, again after the current task.
	 */
	reset(): void {
		this.state.reset();
		this.syncControls(true);
		this.resyncAfterNativeReset();
		this.bump();
	}

	/**
	 * Let the host reset its own state, then rewrite the controls from the store.
	 *
	 * @remarks The handler may be async, so the controls are rewritten once it settles
	 * and again after the browser's own reset.
	 */
	async resetThrough(handler: () => void | Promise<void>): Promise<void> {
		this.resyncAfterNativeReset();
		try {
			await handler();
		} finally {
			this.syncControls(true);
			this.bump();
		}
	}

	/**
	 * Write the store values into the controls once more after the current task.
	 *
	 * @remarks The `reset` event fires before the browser resets the form's controls
	 * to their default attributes, which would overwrite the values just restored.
	 */
	private resyncAfterNativeReset(): void {
		clearTimeout(this.resetTimer);
		this.resetTimer = setTimeout(() => {
			this.syncControls(true);
			this.bump();
		}, 0);
	}
}
