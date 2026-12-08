import type { FormDriver } from './form-driver';
import type { FormStateFocusSource } from './form-state-store';
import type { FormStore } from './form-store';
import type { FieldError, FieldRegistration, FieldRegistrationHandle, FieldValues, RegisterOptions } from './types';

const NO_WARNINGS: Readonly<Record<string, FieldError>> = Object.freeze({});

/**
 * Drives the form's own {@link FormStore} as a {@link FormDriver}, so the store
 * itself exposes no member that only the form calls.
 *
 * @remarks The store reads its registered controls directly whenever it validates, so
 * there is nothing for `sync` to write or report, and it has no source of warnings.
 *
 * The `reset` event fires before the browser resets the form's controls to their markup
 * defaults, which would undo the values the store just wrote. The driver writes the
 * store's values into every registered control once more after the current task.
 */
export class OwnFormDriver implements FormDriver {
	private readonly handles = new Set<FieldRegistrationHandle>();
	private resetTimer: ReturnType<typeof setTimeout> | undefined;

	constructor(readonly store: FormStore) {}

	get errors(): Partial<Record<string, FieldError>> {
		return this.store.errors;
	}

	get warnings(): Partial<Record<string, FieldError>> {
		return NO_WARNINGS;
	}

	subscribe(listener: () => void): () => void {
		return this.store.subscribe(listener);
	}

	getRevision(): number {
		return this.store.getRevision();
	}

	register(registration: FieldRegistration): FieldRegistrationHandle {
		const handle = this.store.register(registration);
		this.handles.add(handle);
		return {
			...handle,
			unregister: () => {
				this.handles.delete(handle);
				handle.unregister();
			},
		};
	}

	updateFieldOptions(name: string, options: RegisterOptions): void {
		this.store.updateFieldOptions(name, options);
	}

	getRegisteredFieldNames(): string[] {
		return this.store.getRegisteredFieldNames();
	}

	shouldDisplayFieldError(name: string): boolean {
		return this.store.shouldDisplayFieldError(name);
	}

	handleFieldChange(name: string): Promise<void> {
		return this.store.handleFieldChange(name);
	}

	handleFieldFocus(name: string, source: FormStateFocusSource): void {
		this.store.focus(name, { source });
	}

	/** @remarks Blurs only while the store holds the visit under `name`, as an injected store's driver does. */
	handleFieldBlur(name: string): Promise<void> {
		return this.store.getFocusedPath() === name ? this.store.handleFieldBlur(name) : Promise.resolve();
	}

	handleSubmit(
		onValid: (values: FieldValues) => void | Promise<void>,
		onInvalid?: (errors: Partial<Record<string, FieldError>>, error?: unknown) => void,
	): Promise<void> {
		return this.store.handleSubmit(onValid, onInvalid);
	}

	reset(): void {
		this.store.reset();
		clearTimeout(this.resetTimer);
		this.resetTimer = setTimeout(() => {
			for (const handle of this.handles) {
				handle.refresh();
			}
		}, 0);
	}

	sync(): void {}
}
