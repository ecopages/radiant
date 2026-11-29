import { FormAssociatedElement, type FormValue } from '@ecopages/radiant/form-associated-element';
import { getAriaControlTarget, RUI_CONTROL_RESET_EVENT } from '@/lib/form/control-protocol';
import { emitValueEvents } from '@/lib/form/value-events';

const STATE_KEY = 'value';

/** Native form lifecycle shared by catalog controls whose selection is a list of strings. */
export abstract class MultiValueFormControl extends FormAssociatedElement {
	static override get observedAttributes(): string[] {
		return [...super.observedAttributes, 'required'];
	}

	abstract value: string[];
	declare required: boolean;

	constructor() {
		super();
		this.createReactiveProp('required', { type: Boolean, reflect: true, defaultValue: false });
	}

	protected get participatesInForm(): boolean {
		return true;
	}

	protected override formValue(): FormValue {
		if (!this.participatesInForm || !this.name || this.value.length === 0) {
			return null;
		}
		return this.entriesFor(this.name);
	}

	/** @remarks Independent of the submit name and preserves selected values containing commas. */
	protected override formState(): FormValue {
		return this.entriesFor(STATE_KEY);
	}

	private entriesFor(name: string): FormData {
		const entries = new FormData();
		for (const value of this.value) {
			entries.append(name, value);
		}
		return entries;
	}

	protected override restoreFormState(state: FormValue): void {
		if (!this.participatesInForm) {
			return;
		}
		if (state instanceof FormData) {
			this.value = state.getAll(STATE_KEY).filter((value) => typeof value === 'string');
		} else if (typeof state === 'string') {
			this.value = state ? [state] : [];
		}
	}

	override formResetCallback(): void {
		if (!this.participatesInForm) return;
		super.formResetCallback();
		const form = this.internals?.form;
		if (form) {
			const nativeDefault = this.value;
			this.dispatchEvent(new CustomEvent(RUI_CONTROL_RESET_EVENT, { bubbles: true, detail: form }));
			if (this.value !== nativeDefault) this.syncFormValue();
		}
	}

	protected override syncFormValue(): void {
		if (this.internals && this.participatesInForm && this.required && this.value.length === 0) {
			const target = getAriaControlTarget(this);
			this.internals.setValidity({ valueMissing: true }, 'Select at least one option.', target);
		} else {
			this.internals?.setValidity({});
		}
		super.syncFormValue();
	}

	/** @remarks The form reads validity during the bubbling events, before the reactive update. */
	protected commitSelection(): void {
		this.syncFormValue();
		emitValueEvents(this, { commit: true });
	}
}
