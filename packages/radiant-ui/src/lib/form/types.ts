import type { FormStateFocusSource, NativeValidity } from './form-state-store';

export type ValidationMode = 'onSubmit' | 'onBlur' | 'onChange' | 'onTouched' | 'all';

export type FieldValues = Record<string, unknown>;

/**
 * An error at one field path.
 *
 * @remarks Both members are optional, and an entry may carry other fields, which
 * the form leaves alone. The presence of an entry in an errors record is what
 * makes a field invalid (`aria-invalid`, a failed `validate`, a blocked submit);
 * a missing or empty `message` shows no text.
 */
export type FieldError = {
	type?: string;
	/** The constraint behind `type`, for a message: `{ minLength: 8 }`. */
	params?: Record<string, unknown>;
	message?: string;
	/** Where the error came from, such as `native`, `validation` or `server`. */
	source?: string;
};

export type FieldRules = {
	required?: boolean | string;
	min?: number | { value: number; message: string };
	max?: number | { value: number; message: string };
	minLength?: number | { value: number; message: string };
	maxLength?: number | { value: number; message: string };
	pattern?: RegExp | { value: RegExp; message: string };
	validate?:
		| ((value: unknown, values: FieldValues) => boolean | string | Promise<boolean | string>)
		| Record<string, (value: unknown, values: FieldValues) => boolean | string | Promise<boolean | string>>;
};

export type ResolverSuccess<T extends FieldValues> = {
	values: T;
	errors: Record<string, never>;
};

export type ResolverError<_T extends FieldValues> = {
	values: Record<string, never>;
	errors: Partial<Record<string, FieldError>>;
};

export type ResolverResult<T extends FieldValues> = ResolverSuccess<T> | ResolverError<T>;

export type Resolver<T extends FieldValues = FieldValues> = (
	values: T,
	context: ResolverContext,
	options: ResolverOptions<T>,
) => ResolverResult<T> | Promise<ResolverResult<T>>;

export type ResolverContext = {
	names?: string[];
	fields: Record<string, { rules?: FieldRules }>;
};

export type ResolverOptions<_T extends FieldValues> = {
	criteriaMode?: 'firstError' | 'all';
	names?: string[];
};

export type FormState<_T extends FieldValues = FieldValues> = {
	values: FieldValues;
	errors: Partial<Record<string, FieldError>>;
	touched: Partial<Record<string, boolean>>;
	dirty: Partial<Record<string, boolean>>;
	isSubmitting: boolean;
	isSubmitted: boolean;
	isValid: boolean;
};

export type RegisterOptions = {
	rules?: FieldRules;
	defaultValue?: unknown;
	shouldUnregister?: boolean;
};

/** A control's own validity, as `ElementInternals.setValidity` reports it. */
export type FieldControlValidity = {
	valid: boolean;
	/** The failing `ValidityState` flag (`valueMissing`, `typeMismatch`, ...); `customError` when a reader gave none. */
	type?: string;
	/** The constraint the control failed, such as `{ minLength: 8 }`. */
	params?: Record<string, unknown>;
	/** The control's own `validationMessage`, when it has one. */
	message?: string;
};

/**
 * What registering a field returns. It identifies the registration itself, not its
 * name, so it stays valid when the field is renamed and a swap of two names cannot
 * lose either registration.
 */
export type FieldRegistrationHandle = {
	/** Move this registration to another name, keeping its state; a no-op once removed. */
	rename(name: string): void;
	/** Remove this registration; a no-op once removed. */
	unregister(): void;
	/**
	 * Write the form's value for this registration into its control, unless the control already
	 * holds it, and report the control's validity. Call it when the control appears after registration.
	 *
	 * @remarks The built-in store updates a validated path's native error without calling the resolver.
	 * An edit reported by `getEdited` still follows the form's change validation mode.
	 */
	refresh(): void;
};

export type FieldRegistration = RegisterOptions & {
	/** The field element, so the form can order registered fields by document position. */
	element: Element;
	/** The name at registration time; later names come from {@link FieldRegistrationHandle.rename}. */
	name: string;
	getValue: () => unknown;
	setValue: (value: unknown) => void;
	/**
	 * Whether the visitor changed the control before the form first wrote it, typing into server-rendered markup
	 * before the scripts loaded. A form that finds it so publishes the control's value as a user change instead of
	 * writing the store's value into it. Omitted, the control is always seeded from the store.
	 */
	getEdited?: () => boolean;
	getRules?: () => FieldRules | undefined;
	/** Whether the built-in store should skip this control during validation and submission. */
	getDisabled?: () => boolean;
	/**
	 * Read at validation time. Returns the failing native fact, `null` when valid, or `undefined` when the control
	 * cannot say yet, as before its element is defined. Nothing is reported for a control that cannot say, and the
	 * built-in store then uses the fact last reported for its path.
	 */
	getValidity?: () => NativeValidity | null | undefined;
	/** Move focus to this field's control. */
	focus?: () => void;
	onBlur?: () => void;
	onChange?: () => void;
};

/**
 * What a field hands `RuiForm` to register: a {@link FieldRegistration} whose key the form reads from the control.
 */
export type FormFieldRegistration = Omit<FieldRegistration, 'name'> & {
	/**
	 * The name the control carries now. The form reads it whenever it needs the key: on `change()`, `blur()`,
	 * `updateOptions()` and `refresh()`, at submission and in `focusField`. A name that changed moves the registration;
	 * `''` releases it. A store change moves it too, but does not release it: a render can still be assigning the name.
	 */
	getName: () => string;
};

/**
 * What `FormContextActions.register` returns: the field's channel to the form. The form resolves the key from
 * {@link FormFieldRegistration.getName} itself, so it is the one owner of the key.
 *
 * @remarks Registering a control that has no name yet returns a handle whose `name` is `''` and whose calls do nothing:
 * register again once the control has a name.
 */
export type FormFieldHandle = {
	/** The name the form holds this registration under, `''` once it is released or when it never registered. */
	readonly name: string;
	/** Report a value change of the control. */
	change(): void;
	/** Report that focus came into the field from outside it; once per visit. */
	focus(source: FormStateFocusSource): void;
	/** Report that focus left the field. */
	blur(): void;
	/** Update the rules and default the form keeps for this registration. */
	updateOptions(options: RegisterOptions): void;
	/**
	 * Write the form's value into the control again and report its validity, for a control that appeared late. The form
	 * reads the control's name first, so a rename moves the registration, and a name the control lost releases it.
	 */
	refresh(): void;
	/** Remove this registration; a no-op once released. */
	unregister(): void;
};
