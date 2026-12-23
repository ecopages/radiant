import type { ControllerHost } from '../../../controllers/controller';
import { createFocusWithinController, type FocusWithinController } from '../../../controllers/focus-within-controller';
import type { FormStateFocusSource, FormStateStore } from '@/lib/form/form-state-store';
import { isProgramFocus } from '@/lib/form/program-focus';
import type { FormFieldHandle } from '@/lib/form/types';

/** What a {@link FieldVisit} reads from its field. */
export type FieldVisitConfig = {
	getRegistration: () => FormFieldHandle | undefined;
	getStore: () => FormStateStore | undefined;
	/** Runs when focus comes in, before the registration is read. */
	onEnter: () => void;
};

/**
 * Tells the form when the user is in a field: from the focus that comes into it, popup included, until focus leaves.
 *
 * @remarks The form is told once per visit, so moving between the control's own elements, or into the portaled popup
 * of a `rui-select`, `rui-combobox` or `rui-date-range-picker` and back, is no new visit. The watched root is the
 * field element, so no event resolves the control: a focus elsewhere in the page is ruled out by one `contains`.
 */
export class FieldVisit {
	/**
	 * The store the form was told the user is in this field, or `null` between visits.
	 *
	 * @remarks Held only to tell one store from another, so a store `connect` puts in the place of the one the visit
	 * was reported to hears the visit too. The field never reads it: the form decides whether a visit is open.
	 */
	private store: FormStateStore | null = null;
	/**
	 * The registration the open visit was reported through.
	 *
	 * @remarks A control that loses its name and gets another while it keeps focus is registered again, as a new
	 * registration, and the visit of the old one is over: only a visit opened through the current registration blocks
	 * a new focus report.
	 */
	private registration: FormFieldHandle | undefined;
	private readonly focusWithin: FocusWithinController;

	constructor(
		field: ControllerHost & HTMLElement,
		private readonly config: FieldVisitConfig,
	) {
		this.focusWithin = createFocusWithinController(field, {
			getRoot: () => field,
			onEnter: (event) => this.enter(isProgramFocus(event) ? 'program' : 'user'),
			onLeave: () => this.leave(),
		});
	}

	/**
	 * Opens the visit, with the source `program` only while Radiant itself moves focus (see `moveFocus` in
	 * `program-focus.ts`).
	 */
	private enter(source: FormStateFocusSource): void {
		this.config.onEnter();
		const registration = this.config.getRegistration();
		if ((this.store && this.registration === registration) || !registration?.name) {
			return;
		}
		this.store = this.config.getStore() ?? null;
		this.registration = registration;
		registration.focus(source);
	}

	/**
	 * Tells the form the user left, when focus goes outside the field and the popup it owns, or when the field
	 * leaves the document mid-visit.
	 *
	 * @remarks The form reports the blur only while the store holds the visit under the field's key: a reset, or a row
	 * removal in a store that has rows, can end it while the field still holds focus, and then the store hears none.
	 */
	leave(): void {
		if (this.store) {
			this.store = null;
			this.registration = undefined;
			this.config.getRegistration()?.blur();
		}
	}

	/**
	 * Opens the visit of a field that already holds focus when the form registers it, as a server-rendered `autofocus`
	 * control does before any script ran.
	 */
	enterIfFocused(): void {
		if (this.focusWithin.isFocused) {
			this.enter('user');
		}
	}

	/**
	 * Reports the visit in progress to a store that `connect` put in place of the one it was reported to; the replaced
	 * store hears no blur.
	 */
	followStore(): void {
		const store = this.config.getStore();
		const registration = this.config.getRegistration();
		if (this.store && store !== this.store && registration?.name) {
			this.store = store ?? null;
			registration.focus('user');
		}
	}
}
