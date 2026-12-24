import type { JSX_PROPS } from '@ecopages/jsx';
import {
	RadiantElement,
	customElement,
	onEvent,
	onUpdated,
	prop,
	registerSsrPreparationCallback,
} from '@ecopages/radiant';
import { consumeContext, onContextUpdate, provideContext } from '@ecopages/radiant/context';
import type { ContextProvider } from '@ecopages/radiant/context';
import {
	findFieldControl,
	findControlledFieldErrors,
	findFieldDescription,
	findFieldError,
	findFieldErrorElements,
	findFieldWarningElements,
	getHeldNativeControls,
	supportsAriaFieldState,
	findFieldLabel,
	focusFieldControl,
	getAriaControlTargets,
	getDeclaredAriaTargets,
	isNativeTextControl,
	isFieldValueEvent,
	paintsOwnFieldAria,
	readControlDisabled,
	readControlEdited,
	readControlName,
	readControlValue,
	readControlValidity,
	RUI_CONTROL_CONNECT_EVENT,
	RUI_FIELD_DEFAULT_VALUE_ATTR,
	RUI_FIELD_MANAGED_ATTR,
	writeControlValue,
} from '@/lib/form/control-protocol';
import { formContext, type FormContextValue } from '@/lib/form/form-context';
import type { FormStateFocusSource, FormStateStore } from '@/lib/form/form-state-store';
import { isProgramFocus } from '@/lib/form/program-focus';
import { fieldContext, type FieldContextValue } from './field-context';
import type { FieldRules, FormFieldHandle, FormFieldRegistration } from '@/lib/form/types';
import {
	bindVisibleLabel,
	findElementInLabelRoot,
	focusTargetOnLabelPress,
	pointLabelAt,
	releaseVisibleLabel,
} from '../shared/field-label';
import {
	findRequiredDescriptionId,
	getRequiredDescriptionId,
	holdRequiredDescription,
	isRequiredDescriptionId,
	setRequiredByField,
	syncRequiredDescription,
} from '../shared/required-description';
import { replaceDescribedByIds } from '../shared/described-by';
import { uniqueId } from '@/lib/unique-id';
import { createEventListenerController } from '../../../controllers/event-listener-controller';
import { createFocusWithinController, type FocusWithinController } from '../../../controllers/focus-within-controller';
import { createMutationController } from '../../../controllers/mutation-controller';
import { warnOnceInDevelopment } from '@ecopages/radiant/helpers/dev-warnings';

/** The group hosts whose ARIA target can carry no `aria-required`, and holds no control that renders one. */
const DESCRIBED_AS_REQUIRED: ReadonlySet<string> = new Set(['rui-checkbox-group', 'rui-tag-group']);

const ID_PREFIX = 'rui-field';

/**
 * The description, error and controlled error ids a field writes: its {@link uniqueId}, then the part. A server render
 * wrote ids the field in the browser never published, so their shape is what tells them from authored ones.
 */
const FIELD_ID = new RegExp(`^${ID_PREFIX}-[0-9a-f]{32}-(?:desc|error|controlled-error-\\d+)$`);

/** A `pattern` as the hydration script carries it: JSON turns a `RegExp` into `{}`. */
type PatternData = Pick<RegExp, 'source' | 'flags'>;

/**
 * The JSON-safe form of `FieldRules` in the hydration script, with the `pattern` beside the rules: the provider merges
 * the script into {@link fieldContext} as it is, so no read of `rules` finds a pattern as data.
 */
type HydrationRules = {
	rules?: Omit<FieldRules, 'validate' | 'pattern'>;
	hydrationPattern?: PatternData | { value: PatternData; message: string };
};

/** The hydration script of this field's own {@link fieldContext}. */
const HYDRATION_SCRIPT = ':scope > script[data-hydration-key="fieldProvider"]';

/**
 * Swaps the `RegExp` of a `pattern` rule, bare or with a message, or swaps it back.
 *
 * @remarks The message of `{ value, message }` is kept, and a bare pattern stays bare.
 */
function mapPattern<From extends object, To>(
	pattern: From | { value: From; message: string },
	convert: (from: From) => To,
): To | { value: To; message: string } {
	return 'value' in pattern ? { value: convert(pattern.value), message: pattern.message } : convert(pattern);
}

/** A `validate` function can't survive serialization and is dropped, same as any function crossing that boundary. */
function toHydrationRules(rules: FieldRules | undefined): HydrationRules {
	if (!rules) {
		return {};
	}
	const { validate: _validate, pattern, ...serializable } = rules;
	return {
		rules: serializable,
		hydrationPattern: pattern && mapPattern(pattern, ({ source, flags }: RegExp) => ({ source, flags })),
	};
}

function fromHydrationRules({ rules, hydrationPattern }: HydrationRules): FieldRules | undefined {
	return (
		rules && {
			...rules,
			pattern:
				hydrationPattern &&
				mapPattern(hydrationPattern, ({ source, flags }: PatternData) => new RegExp(source, flags)),
		}
	);
}

/** Keeps the authored id of `element`, and gives it `id` when it has none or one a field generated. */
function claimId(element: HTMLElement | null, id: string): string {
	if (!element) {
		return id;
	}
	if (!element.id || FIELD_ID.test(element.id)) {
		element.id = id;
	}
	return element.id;
}

export type RuiFieldProps = {
	rules?: FieldRules;
	defaultValue?: unknown;
	defaultValueData?: string;
	/** Presentation only: `aria-required` and the required marker; validates nothing. */
	required?: boolean;
	/** The hidden text that says a `group` or `list` target is required. Unset by default, which shows `'Required'`. */
	requiredText?: string;
	/** Standalone error message when not using a form provider. */
	error?: string;
	/** Standalone invalid flag when not using a form provider. */
	invalid?: boolean;
};

/**
 * `<rui-field>` — connect a control to `<rui-form>` (store, validation, label, error).
 *
 * The custom element is a behavior host: it queries authored light-DOM children,
 * registers with the form via {@link formContext}, forwards control events, and
 * applies presentation (errors, ARIA) from the form-published `fields` map.
 * It is not a listed form control. Native `FormData` comes from the child, which carries its own `name` and
 * `disabled`: the field only reads the control's name (`readControlName`) and registers the control with the form
 * under it, and writes no name or disabled state itself.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - One control — `[data-rui-control]` or a known host tag (`rui-checkbox`, `rui-switch`,
 *   `rui-slider`, `rui-knob`, `rui-number-field`, `rui-select`, …). The field reads and
 *   writes values through the control protocol; see each host's contract for inner targets.
 *   Third-party hosts: register a value adapter with `registerFieldControl` before
 *   connection, stamp `data-rui-control`, dispatch `input` (and `change` on commit) on the host itself after
 *   updating `value`,
 *   and call `announceControlConnect` (a bubbling `rui-control-connect`) when connecting so
 *   a field that registered earlier can seed it. A native `<input>`, `<select>` or
 *   `<textarea>` marked `data-rui-control` announces nothing: it must be inside the field
 *   when the field connects, and one inserted later is picked up on the next sync.
 *
 * Optional:
 * - `[data-rui-field-label]` — visible label. Host sets `htmlFor` when the target is a labelable element (a native
 *   control or a form-associated host), and never on a group or a `div`-based control, which `aria-labelledby` names.
 * - `[data-rui-field-description]` — helper text. Host sets `id` (an authored one is kept) and wires
 *   `aria-describedby`.
 * - `[data-rui-field-error]` — error region. Host sets `id` (an authored one is kept), `textContent`, and `hidden`.
 * - `[data-rui-field-warning]` — warning region. Host sets `textContent` and `hidden`.
 * - `[data-ref="field"]` — column wrapping children; used to locate error regions.
 *
 * On each ARIA target the host writes `id` (when missing), `data-rui-field-managed`,
 * `aria-invalid`, `aria-required`, and `aria-describedby`. In `aria-describedby` it adds and removes its own ids only,
 * after the ids already there, which it keeps.
 * A target with `role="group"` or `role="list"` gets neither `aria-invalid` nor `aria-required`, which those roles do
 * not support: the native controls it holds (the checkboxes of a checkbox group) carry `aria-invalid="true"` while
 * invalid. A required checkbox or tag group says so in its description instead: the field adds a hidden `Required` text
 * to the group host and lists it after the other ids in the target's `aria-describedby`. It marks no control of a group
 * required; the date input renders `aria-required` on its own segments.
 * `aria-required` is set when the `required` attribute is present or a `required` rule exists:
 * the attribute is presentation only and works in every mode, including with an injected store
 * that ignores `rules`. `fieldContext.required` carries the same flag for a required marker.
 * Do not fight those attributes on controls inside a field.
 *
 * A host registered with `registerFieldControl` that declares `data-rui-aria-target(s)` is the exception:
 * the field writes no `id`, `data-rui-field-managed` or ARIA for it, because its target usually renders after
 * the field connected. The field publishes that state on {@link fieldContext} (`controlId`, `labelId`, `describedBy`,
 * `invalid`, `required`) and the host binds it onto its target: `{...fieldAria(this.field)}` in a `render()`
 * tree, or `@bindTo(fieldAriaBindings(selector))` on the field holding the context for authored DOM. Both also set
 * `data-rui-field-managed` on the target, so a Radiant UI control nested in the host leaves the painted labelling
 * alone. The published `describedBy` starts with the ids the target already lists in its `aria-describedby`. If the
 * host
 * declares its target only when it connects, the next sync removes what the field wrote on it before (an authored
 * `id` stays).
 *
 * Nested hosts: any registered control host inside the field tree (see control protocol).
 *
 * @element rui-field
 *
 * @attr {string} error - Standalone error message when not using a form provider. Default: `''`.
 * @attr {boolean} invalid - Standalone invalid flag when not using a form provider. Default: `false`.
 * @attr {string} required-text - The hidden text that says a `group` or `list` target is required. Unset by default,
 * which shows `'Required'`.
 * @attr {string} data-default-value - JSON-serialized default value for SSR hydration. Default: `undefined`.
 *
 * @remarks
 * `rules` and `defaultValue` are object props — they only reach the element via
 * `prop:` bindings from the `RuiField` view, not plain attributes.
 *
 * **Why a custom element?** The field must observe an ancestor form context and
 * apply ARIA + error text to light-DOM nodes after mount — a JSX wrapper has no
 * lifecycle hook for that. The host queries `[data-ref="field"]` and data attrs.
 */
@customElement('rui-field')
export class RuiField extends RadiantElement {
	declare readonly [JSX_PROPS]?: RuiFieldProps;

	@prop({ type: Object, attribute: false }) rules?: FieldRules;
	@prop({ type: Object, attribute: false, defaultValue: undefined }) defaultValue?: unknown;
	@prop({ type: String, attribute: RUI_FIELD_DEFAULT_VALUE_ATTR }) defaultValueData?: string;
	/**
	 * Presentation only: marks the field required for `aria-required` and the required
	 * marker. It validates nothing; with the built-in store a `required` rule validates
	 * and also implies this flag, and an injected store validates for itself.
	 */
	@prop({ type: Boolean, reflect: true, defaultValue: false }) required: boolean;
	@prop({ type: String, defaultValue: '' }) error: string;
	@prop({ type: Boolean, reflect: true, defaultValue: false }) invalid: boolean;
	@prop({ type: String, attribute: 'required-text', defaultValue: undefined }) requiredText?: string;

	@provideContext({
		context: fieldContext,
		initialValue: {
			controlId: '',
			descriptionId: '',
			errorId: '',
			labelId: '',
			describedBy: '',
			error: undefined,
			invalid: false,
			required: false,
		},
		hydrate: Object,
		serialize: ({ rules, ...value }) => ({ ...value, ...toHydrationRules(rules) }),
	})
	fieldProvider: ContextProvider<typeof fieldContext>;

	@consumeContext(formContext)
	private formContextProvider?: ContextProvider<typeof formContext>;

	private readonly uid = uniqueId(ID_PREFIX);
	private serverRulesAdopted = false;
	/**
	 * Waits for the hydration script of server markup the parser is still adding, which it does when the element was
	 * defined before its markup: the script follows the control.
	 */
	private readonly serverScriptObserver = createMutationController(this, {
		getTarget: () => (this.isServerRendered && !this.serverRulesAdopted ? this : null),
		options: { childList: true, subtree: true, characterData: true },
		onMutate: () => {
			if (this.adoptServerRules()) {
				this.serverScriptObserver.destroy();
				this.connectToForm();
			}
		},
	});
	/** The field's own ids in the last `describedBy`, which for a painted target also lists its authored ones. */
	private fieldDescribedBy: readonly string[] = [];
	private targetObserver?: MutationObserver;
	private awaitedHost: HTMLElement | null = null;
	/** The id of the visible label this field bound to each target with `aria-labelledby`. */
	private readonly boundLabels = new WeakMap<HTMLElement, string>();
	/** The `id` this field assigned to each target, as opposed to an authored one. */
	private readonly assignedIds = new WeakMap<HTMLElement, string>();
	/**
	 * The name its control carries, which the field registers with and the form reads through `getName` whenever it
	 * needs the key.
	 *
	 * @remarks The name lives on the control. Before the field is registered, it reads the name when the form becomes
	 * ready, when a control connects, on the control's events and when its `name` attribute changes, so a control named
	 * later is registered then.
	 */
	private resolveFieldName(): string {
		return readControlName(findFieldControl(this));
	}

	private registration?: FormFieldHandle;
	private readonly focusWithin: FocusWithinController;
	/**
	 * The store the form was told the user is in this field, from the focus until the field says the user left, or
	 * `null` between visits.
	 *
	 * @remarks Held only to tell one store from another, so a store `connect` puts in the place of the one the visit
	 * was reported to hears the visit too. The field never reads it: the form decides whether a visit is open.
	 */
	private visitStore: FormStateStore | null = null;
	/**
	 * The registration the open visit was reported through.
	 *
	 * @remarks A control that loses its name and gets another while it keeps focus is registered again, as a new
	 * registration, and the visit of the old one is over: only a visit opened through the current registration blocks
	 * a new focus report.
	 */
	private visitRegistration: FormFieldHandle | undefined;
	private nameObserver?: MutationObserver;
	private watchedControl: HTMLElement | null = null;
	/**
	 * @remarks Set while `register` runs: registering publishes the form context synchronously, and this field must not
	 * register again inside that publish before the handle is returned.
	 */
	private registering = false;

	/** Whether the form holds a registration for this field; the form releases it when the control loses its name. */
	private get registeredWithForm(): boolean {
		return this.registering || Boolean(this.registration?.name);
	}

	/**
	 * Registers SSR-prep rules on `fieldProvider` so hydrated fields recover them after a real SSR
	 * round-trip (`prop:rules` does not survive that boundary; `connectedCallback` never runs during
	 * SSR), and starts the one listener for the control's value events.
	 *
	 * @remarks The listener takes `input` and `change` in the bubble phase, so a wrapper's own
	 * capture listener has already synced its state. Light DOM cannot hide an inner part's event, nor
	 * a nested host's, so {@link isFieldValueEvent} decides: the event counts only when its target is
	 * the control host, or a member native input of a wrapper or group. Both event types write the
	 * form; the form drops a write whose value equals the store's.
	 *
	 * Server rendering publishes `required` and `invalid` from the host's own props before the control serializes, as
	 * a control that renders them, such as the date input's segments, serializes before the field syncs.
	 */
	constructor() {
		super();
		registerSsrPreparationCallback(
			this,
			() =>
				this.fieldProvider.setContext({
					required: this.isRequired(),
					invalid: this.resolveInvalid('', undefined),
				}),
			'beforeAuthoredChildren',
		);
		registerSsrPreparationCallback(this, () => {
			this.fieldProvider.setContext({ rules: this.readFieldRules() });
			this.syncField();
		});
		this.focusWithin = createFocusWithinController(this, {
			getRoot: () => this,
			onEnter: (event) => this.enterVisit(isProgramFocus(event) ? 'program' : 'user'),
			onLeave: () => this.leaveVisit(),
		});
		createEventListenerController(this, {
			getTarget: () => this,
			type: ['input', 'change'],
			listener: (event) => {
				if (isFieldValueEvent(this, event)) {
					this.syncControlToForm();
				}
			},
		});
	}

	/**
	 * @remarks The server's rules are published here rather than in `onConnected()`, which runs a microtask later: a
	 * control that upgrades together with the field reads {@link fieldContext} before then.
	 */
	override connectedCallback(): void {
		this.adoptServerRules();
		super.connectedCallback();
	}

	protected override onConnected(): void {
		this.connectToForm();
	}

	/**
	 * Publishes the rules of the server's hydration script on {@link fieldContext}, once, with the `pattern` as a
	 * `RegExp`.
	 *
	 * @remarks Read from the script, not from the provider, which stops hydrating at its first `setContext`: a script
	 * that arrives after the field first synced would be lost.
	 *
	 * @returns Whether this call read the script.
	 */
	private adoptServerRules(): boolean {
		if (this.serverRulesAdopted) {
			return false;
		}
		const script = this.querySelector(HYDRATION_SCRIPT);
		const payload = this.parseJsonAttr(script?.textContent) as HydrationRules | undefined;
		if (!payload) {
			return false;
		}
		this.serverRulesAdopted = true;
		const rules = fromHydrationRules(payload);
		if (rules) {
			this.fieldProvider.setContext({ rules });
		}
		return true;
	}

	override disconnectedCallback(): void {
		this.leaveVisit();
		this.watchName(null);
		this.watchForTarget(null);
		this.releaseRegistration();
		super.disconnectedCallback();
	}

	/**
	 * Watches the `name` attribute of the resolved control, and nothing else, so a rename takes effect at once instead of
	 * at the field's next sync.
	 *
	 * @remarks The observer is created on the first control a connected field in a ready form watches, never on the
	 * server, and is disconnected when the control changes or the field disconnects. It takes no `subtree` or
	 * `childList`: only the control's own attribute. A host whose `name` is a property must reflect it to the attribute.
	 */
	private watchName(control: HTMLElement | null): void {
		const target = this.isConnected && this.currentFormContext?.ready ? control : null;
		if (target === this.watchedControl) {
			return;
		}
		this.nameObserver?.disconnect();
		this.watchedControl = target;
		if (target) {
			this.nameObserver ??= new MutationObserver(() => this.onControlRenamed());
			this.nameObserver.observe(target, { attributes: true, attributeFilter: ['name'] });
		}
	}

	/**
	 * Has the form read the name its control carries now, which moves or releases the registration, or registers the
	 * field when a control just gained one.
	 */
	private onControlRenamed(): void {
		if (this.registeredWithForm) {
			this.registration?.refresh();
		} else {
			this.registerIfNamed();
		}
	}

	/**
	 * Drops the form registration.
	 *
	 * @remarks The state is cleared before the form is told, because unregistering publishes the form context
	 * synchronously and this field syncs again inside that publish.
	 */
	private releaseRegistration(): void {
		const registration = this.registration;
		this.registration = undefined;
		registration?.unregister();
	}

	private get currentFormContext(): FormContextValue | undefined {
		return this.formContextProvider?.getContext();
	}

	private parseJsonAttr(raw: string | null | undefined): unknown {
		if (!raw) {
			return undefined;
		}
		try {
			return JSON.parse(raw);
		} catch {
			return undefined;
		}
	}

	/**
	 * Prefers the live `rules` prop — it's the only channel that can carry a `validate`
	 * function. Falls back to `fieldProvider`'s own context, which recovers rules after a
	 * real SSR hydrate, since `prop:rules` itself doesn't survive that boundary.
	 */
	private readFieldRules(): FieldRules | undefined {
		const rules = this.rules;
		if (rules && typeof rules === 'object' && !Array.isArray(rules) && Object.keys(rules).length > 0) {
			return rules;
		}
		return this.fieldProvider.getContext()?.rules;
	}

	private readDefaultValue(): unknown {
		if (this.defaultValue !== undefined) {
			return this.defaultValue;
		}
		return this.parseJsonAttr(this.defaultValueData ?? this.getAttribute(RUI_FIELD_DEFAULT_VALUE_ATTR));
	}

	/** `requiredText`, which stays unset unless its author sets it, so a host can tell the two apart. */
	private get shownRequiredText(): string {
		return this.requiredText ?? 'Required';
	}

	private isRequired(): boolean {
		return this.required || Boolean(this.readFieldRules()?.required);
	}

	private resolveErrorMessage(fieldName: string, ctx: FormContextValue | undefined): string | undefined {
		if (this.error) {
			return this.error;
		}
		if (!fieldName) {
			return undefined;
		}
		return ctx && Object.hasOwn(ctx.fields, fieldName) ? ctx.fields[fieldName]?.error : undefined;
	}

	private resolveInvalid(fieldName: string, ctx: FormContextValue | undefined): boolean {
		if (this.invalid) {
			return true;
		}
		if (this.error) {
			return true;
		}
		if (!fieldName) {
			return false;
		}
		return ctx && Object.hasOwn(ctx.fields, fieldName) ? (ctx.fields[fieldName]?.invalid ?? false) : false;
	}

	private buildRegistration(): FormFieldRegistration {
		return {
			element: this,
			getName: () => this.resolveFieldName(),
			rules: this.readFieldRules(),
			getRules: () => this.readFieldRules(),
			defaultValue: this.readDefaultValue(),
			getValue: () => {
				const control = findFieldControl(this);
				return control ? readControlValue(control) : undefined;
			},
			getDisabled: () => {
				const control = findFieldControl(this);
				return control ? readControlDisabled(control) : false;
			},
			getValidity: () => {
				const control = findFieldControl(this);
				return control ? readControlValidity(control) : null;
			},
			focus: () => {
				const control = findFieldControl(this);
				if (control) {
					focusFieldControl(control);
				}
			},
			getEdited: () => {
				const control = findFieldControl(this);
				return control !== null && readControlEdited(control);
			},
			setValue: (value) => {
				const control = findFieldControl(this);
				if (control) {
					writeControlValue(control, value);
				}
			},
		};
	}

	/**
	 * Warns about a control that still has no name once the running render is over. A field in a form registers under
	 * its control's name, so a control with no name is never validated or submitted.
	 *
	 * @remarks A render inserts a control before it assigns the control's properties, `name` included, and a field that
	 * leaves in the same render publishes the form context in between. The render is synchronous, so a microtask runs
	 * after it has assigned them all.
	 */
	private warnIfControlStaysUnnamed(): void {
		queueMicrotask(() => {
			const control = findFieldControl(this);
			if (
				!control ||
				!this.isConnected ||
				this.registeredWithForm ||
				!this.currentFormContext?.ready ||
				readControlName(control)
			) {
				return;
			}
			warnOnceInDevelopment(`rui-field:unnamed:${this.uid}`, () => {
				return `[@ecopages/radiant-ui] A <${control.localName}> inside rui-form has no name, so its field is not registered with the form. Set \`name\` on the control.`;
			});
		});
	}

	/**
	 * Registers the field with a ready form when its control carries a name, or hands a registered field's rules and
	 * default to the form. The form owns the key: it reads the control's name through the registration.
	 */
	private connectToForm(): void {
		const ctx = this.currentFormContext;
		const actions = ctx?.actions;
		if (!ctx?.ready || !actions) {
			this.syncField();
			return;
		}

		if (this.registeredWithForm) {
			this.registration?.updateOptions({
				rules: this.readFieldRules(),
				defaultValue: this.readDefaultValue(),
			});
			this.syncField();
			return;
		}

		if (!this.resolveFieldName()) {
			this.warnIfControlStaysUnnamed();
			this.syncField();
			return;
		}
		this.registering = true;
		try {
			this.registration = actions.register(this.buildRegistration());
		} finally {
			this.registering = false;
		}
		this.syncField();
		this.enterFocusedField();
	}

	/** Registers the field with a ready form first when its control has gained a name since. */
	private registerIfNamed(): void {
		if (!this.registeredWithForm && this.isConnected && this.currentFormContext?.ready) {
			this.connectToForm();
		}
	}

	@onContextUpdate({ context: formContext, requestUpdate: false })
	onFormContextChanged(ctx: FormContextValue): void {
		if (!this.registeredWithForm) {
			if (ctx.ready && this.isConnected) {
				this.connectToForm();
			} else {
				this.syncField();
			}
			return;
		}
		this.syncField();
		this.followFocusToStore(ctx);
	}

	@onUpdated(['rules', 'defaultValue', 'defaultValueData'])
	onRulesUpdated(): void {
		this.connectToForm();
	}

	@onUpdated(['error', 'invalid', 'required', 'requiredText'])
	onPresentationUpdated(): void {
		this.syncField();
	}

	/**
	 * A control host announces itself when it connects, so a control inserted after the
	 * field registered is seeded from the form and reports its validity.
	 *
	 * @remarks A member that connects inside the control (a checkbox of a group) repaints the field too, so the
	 * ARIA it writes onto the members reaches one added later. The control's own connect repaints it for the role
	 * and parts the host sets up as it connects, with or without a form.
	 */
	@onEvent({ selector: '*', type: RUI_CONTROL_CONNECT_EVENT })
	onControlConnect(event: Event): void {
		const control = findFieldControl(this);
		if (!control || !(event.target instanceof Node) || !control.contains(event.target)) {
			return;
		}
		this.syncField();
		if (event.target !== control) {
			return;
		}
		if (!this.registeredWithForm) {
			this.registerIfNamed();
		}
		this.registration?.refresh();
	}

	/**
	 * Opens the visit when focus comes into the field from outside it, popup included, with the source `program`
	 * only while Radiant itself moves focus (see `moveFocus` in `program-focus.ts`).
	 *
	 * @remarks The form is told once per visit, so moving between the control's own elements, or into the portaled popup
	 * of a `rui-select`, `rui-combobox` or `rui-date-range-picker` and back, is no new visit. The watched root is the
	 * field element, so no event resolves the control: a focus elsewhere in the page is ruled out by one `contains`.
	 */
	private enterVisit(source: FormStateFocusSource): void {
		this.registerIfNamed();
		if ((this.visitStore && this.visitRegistration === this.registration) || !this.registration?.name) {
			return;
		}
		this.visitStore = this.currentFormContext?.store ?? null;
		this.visitRegistration = this.registration;
		this.registration.focus(source);
	}

	/**
	 * Tells the form the user left, when focus goes outside the field and the popup it owns, or when the field
	 * leaves the document mid-visit.
	 *
	 * @remarks The form reports the blur only while the store holds the visit under the field's key: a reset, or a row
	 * removal in a store that has rows, can end it while the field still holds focus, and then the store hears none.
	 */
	private leaveVisit(): void {
		if (this.visitStore) {
			this.visitStore = null;
			this.visitRegistration = undefined;
			this.registration?.blur();
		}
	}

	/**
	 * Opens the visit of a field that already holds focus when the form registers it, as a server-rendered `autofocus`
	 * control does before any script ran.
	 */
	private enterFocusedField(): void {
		if (this.focusWithin.isFocused) {
			this.enterVisit('user');
		}
	}

	/**
	 * Reports the visit in progress to a store that `connect` put in place of the one it was reported to; the replaced
	 * store hears no blur.
	 */
	private followFocusToStore(ctx: FormContextValue): void {
		if (this.visitStore && ctx.store !== this.visitStore && this.registration?.name) {
			this.visitStore = ctx.store ?? null;
			this.registration.focus('user');
		}
	}

	/**
	 * The key the field reads its presentation under: the one the form holds its registration under, and the control's
	 * name while there is none, as during server rendering.
	 */
	private presentationKey(controlHost: HTMLElement | null): string {
		return this.registration?.name || readControlName(controlHost);
	}

	/**
	 * Watches a painting host until its target renders. The field publishes no `describedBy` before that, so the
	 * first render of the target keeps the `aria-describedby` its author wrote, for {@link listDescribedBy}.
	 */
	private watchForTarget(host: HTMLElement | null): void {
		const awaited = this.isConnected ? host : null;
		if (awaited === this.awaitedHost) {
			return;
		}
		this.targetObserver?.disconnect();
		this.awaitedHost = awaited;
		if (awaited) {
			this.targetObserver ??= new MutationObserver(() => this.describeRenderedTarget());
			this.targetObserver.observe(awaited, { childList: true, subtree: true });
		}
	}

	/**
	 * The `describedBy` to publish. For a painting host it is empty until the target renders, then lists the ids the
	 * target lists on its own ahead of `fieldIds`, since the host binds it over the target's attribute.
	 *
	 * @remarks A painted `group` or `list` target supports no `aria-required`, so a required field adds the id of a
	 * `Required` text it holds, in place of one the target already lists, as a tag group inside the host writes. While
	 * the field says nothing, it lists the one such a group holds.
	 */
	private listDescribedBy(paintingHost: HTMLElement | null, fieldIds: string[], required: boolean): string {
		const [target] = paintingHost ? getDeclaredAriaTargets(paintingHost) : [];
		const awaitsTarget = paintingHost !== null && !target;
		this.watchForTarget(awaitsTarget ? paintingHost : null);
		const listed = target?.getAttribute('aria-describedby')?.split(' ').filter(Boolean) ?? [];
		const heldId = getRequiredDescriptionId(this);
		const saysRequired = required && target !== undefined && !supportsAriaFieldState(target.getAttribute('role'));
		const groupsOwn = target && !saysRequired ? findRequiredDescriptionId(target, paintingHost!) : undefined;
		const authored = listed.filter(
			(id) =>
				!FIELD_ID.test(id) &&
				!(saysRequired && isRequiredDescriptionId(id)) &&
				id !== heldId &&
				id !== groupsOwn &&
				!fieldIds.includes(id) &&
				!this.fieldDescribedBy.includes(id),
		);
		const requiredId = holdRequiredDescription(this, saysRequired, this.shownRequiredText) ?? groupsOwn;
		this.fieldDescribedBy = requiredId ? [...fieldIds, requiredId] : fieldIds;
		return awaitsTarget ? '' : [...authored, ...this.fieldDescribedBy].join(' ');
	}

	/** Publishes the `describedBy` of a painting host once its target has rendered, and changes nothing else. */
	private describeRenderedTarget(): void {
		if (!this.awaitedHost || getDeclaredAriaTargets(this.awaitedHost).length === 0) {
			return;
		}
		const context = this.fieldProvider.getContext();
		const describedBy = this.listDescribedBy(this.awaitedHost, [...this.fieldDescribedBy], context.required);
		this.publishFieldContext({ ...context, describedBy });
	}

	/** Paints the field from the form's presentation and its own props, and changes no registration. */
	private syncField(): void {
		const controlHost = findFieldControl(this);
		this.watchName(controlHost);
		const fieldName = this.presentationKey(controlHost);
		const formCtx = this.currentFormContext;
		const ariaTargets = controlHost ? getAriaControlTargets(controlHost) : [];
		const ariaTarget = ariaTargets[0] ?? null;
		const paintedByHost = controlHost != null && paintsOwnFieldAria(controlHost);
		const controlId = (!paintedByHost && ariaTarget?.id) || `${this.uid}-control`;
		const errorMessage = this.resolveErrorMessage(fieldName, formCtx);
		const invalid = this.resolveInvalid(fieldName, formCtx);
		const required = this.isRequired();

		const { describedBy, descriptionId, errorId } = this.syncDescriptions(errorMessage);
		if (paintedByHost) {
			this.releaseHost(controlHost);
		} else {
			this.syncAriaTargets(ariaTargets, controlId, describedBy, invalid, required);
		}
		if (controlHost && ariaTarget && DESCRIBED_AS_REQUIRED.has(controlHost.localName)) {
			setRequiredByField(controlHost, required, this.shownRequiredText);
			syncRequiredDescription(controlHost, ariaTarget);
		}
		const labelId = this.syncLabel(ariaTargets, ariaTarget, paintedByHost, controlId);
		const listed = this.listDescribedBy(paintedByHost ? controlHost : null, describedBy, required);

		this.syncErrorPresentation(errorMessage);
		this.syncWarningPresentation(this.resolveWarning(fieldName, formCtx));

		const nextFieldContext = {
			controlId: (!paintedByHost && ariaTarget?.id) || controlId,
			descriptionId,
			errorId,
			labelId,
			describedBy: listed,
			error: errorMessage,
			invalid,
			required,
		};
		this.publishFieldContext(nextFieldContext);
	}

	private syncControlToForm(): void {
		this.registerIfNamed();
		this.registration?.change();
	}

	private syncDescriptions(errorMessage: string | undefined) {
		const describedBy: string[] = [];
		const description = findFieldDescription(this);
		const descriptionId = claimId(description, `${this.uid}-desc`);
		if (description) {
			describedBy.push(descriptionId);
		}
		const error = findFieldError(this);
		const errorId = claimId(error, `${this.uid}-error`);
		if (error && errorMessage) describedBy.push(errorId);
		for (const [index, controlled] of findControlledFieldErrors(this).entries()) {
			controlled.id ||= `${this.uid}-controlled-error-${index}`;
			describedBy.push(controlled.id);
		}
		return { describedBy, descriptionId, errorId };
	}

	/**
	 * @remarks A host that paints its own ARIA gets only the label id here; it binds `id` (the context's
	 * `controlId`) and `aria-labelledby` to its target from `fieldContext`. The label's `for` follows the target only
	 * while the target is in the document with that `id` and is labelable, so a target that renders after this sync
	 * is named by `aria-labelledby`, and a press on the label still focuses it.
	 *
	 * @returns The visible label's id, or `''` when there is none.
	 */
	private syncLabel(
		targets: HTMLElement[],
		ariaTarget: HTMLElement | null,
		paintedByHost: boolean,
		controlId: string,
	): string {
		const label = findFieldLabel(this);
		if (!label) {
			this.releaseBoundLabels(targets);
			return '';
		}
		if (paintedByHost) {
			label.id ||= `${this.uid}-label`;
			const findTarget = () => findElementInLabelRoot(label, controlId);
			pointLabelAt(label, findTarget(), controlId);
			focusTargetOnLabelPress(label, findTarget);
			return label.id;
		}
		if (!ariaTarget) {
			return label.id;
		}

		pointLabelAt(label, ariaTarget);
		if (isNativeTextControl(ariaTarget)) {
			focusTargetOnLabelPress(label, () => ariaTarget);
			return label.id;
		}

		const labelId = label.id || `${this.uid}-label`;
		for (const target of targets) {
			bindVisibleLabel(label, target, { controlId: target.id, labelId });
			this.boundLabels.set(target, label.id);
		}
		focusTargetOnLabelPress(label, () => ariaTarget);
		return label.id;
	}

	/**
	 * Takes back the `aria-labelledby` this field wrote for a visible label that has been removed, so the control's
	 * `label` fallback names the target again.
	 */
	private releaseBoundLabels(targets: HTMLElement[]): void {
		const control = findFieldControl(this);
		const fallback = control ? Reflect.get(control, 'label') : undefined;
		for (const target of targets) {
			const bound = this.boundLabels.get(target);
			if (bound !== undefined && target.getAttribute('aria-labelledby') === bound) {
				releaseVisibleLabel(target, typeof fallback === 'string' ? fallback : '');
			}
			this.boundLabels.delete(target);
		}
	}

	/**
	 * Removes what an earlier sync wrote on a host that has since become a custom control (its target declaration
	 * arrived at connect, after the field's first sync).
	 *
	 * @remarks Only the field's own writes go: the managed marker identifies the ARIA, and an `id` is removed only
	 * when it still holds the value the field assigned, so an `id` the author or the host set stays. The `aria-invalid`
	 * the field put on the native controls a group host holds goes too: the host marks them itself from now on, and
	 * it renders after this sync publishes the field context.
	 */
	private releaseHost(host: HTMLElement): void {
		if (!host.hasAttribute(RUI_FIELD_MANAGED_ATTR)) {
			return;
		}
		host.removeAttribute(RUI_FIELD_MANAGED_ATTR);
		for (const name of ['aria-invalid', 'aria-required', 'aria-labelledby']) {
			host.removeAttribute(name);
		}
		this.describe(host, []);
		for (const control of getHeldNativeControls(host)) {
			control.removeAttribute('aria-invalid');
		}
		const assigned = this.assignedIds.get(host);
		this.assignedIds.delete(host);
		if (assigned !== undefined && host.id === assigned) {
			host.removeAttribute('id');
		}
	}

	private syncAriaTargets(
		targets: HTMLElement[],
		controlId: string,
		describedBy: string[],
		invalid: boolean,
		required: boolean,
	): void {
		for (const [index, target] of targets.entries()) {
			if (!target.id) {
				target.id = index === 0 ? controlId : `${controlId}-${index}`;
				this.assignedIds.set(target, target.id);
			}
			target.setAttribute(RUI_FIELD_MANAGED_ATTR, '');
			this.syncInvalid(target, invalid);
			this.syncRequired(target, required);
			this.describe(target, describedBy);
		}
	}

	/**
	 * Puts the field's ids in the target's `aria-describedby` in place of the ones it listed before.
	 *
	 * @remarks The ids of the last publish include that of a controlled error region, which may be authored.
	 * {@link FIELD_ID} covers the ids a server render wrote.
	 */
	private describe(target: HTMLElement, ids: string[]): void {
		const published = this.fieldProvider.getContext().describedBy.split(' ');
		replaceDescribedByIds(target, (id) => FIELD_ID.test(id) || published.includes(id), ids);
	}

	/**
	 * Paints `aria-invalid` where assistive technology reads it.
	 *
	 * @remarks A target whose role supports it (a native input, `combobox`, `slider`, `radiogroup`) carries
	 * `aria-invalid="true|false"`. A `group` or `list` target never carries it, as those roles do not support it: the
	 * native controls it holds (the checkboxes of a group) carry `aria-invalid="true"` while invalid and none while
	 * valid. The field repaints on every change and when a control connects inside the target, so a checkbox added
	 * later is marked too. A group of rendered parts marks them itself from `fieldContext` (the date input's
	 * segments), and the tag list's tags (`listitem`) do not support it either: the error reaches the list through
	 * `aria-describedby`.
	 */
	private syncInvalid(target: HTMLElement, invalid: boolean): void {
		if (supportsAriaFieldState(target.getAttribute('role'))) {
			target.setAttribute('aria-invalid', String(invalid));
			return;
		}
		target.removeAttribute('aria-invalid');
		for (const control of getHeldNativeControls(target)) {
			if (invalid) control.setAttribute('aria-invalid', 'true');
			else control.removeAttribute('aria-invalid');
		}
	}

	private syncRequired(target: HTMLElement, required: boolean): void {
		if (required && supportsAriaFieldState(target.getAttribute('role'))) {
			target.setAttribute('aria-required', 'true');
		} else {
			target.removeAttribute('aria-required');
		}
	}

	private syncWarningPresentation(warning: string | undefined): void {
		for (const region of findFieldWarningElements(this)) {
			setTextIfChanged(region, warning ?? '');
			region.hidden = !warning;
			if (warning) region.removeAttribute('hidden');
		}
	}

	private resolveWarning(fieldName: string, ctx: FormContextValue | undefined): string | undefined {
		if (!fieldName) {
			return undefined;
		}
		const fields = ctx?.fields;
		return fields && Object.hasOwn(fields, fieldName) ? fields[fieldName]?.warning : undefined;
	}

	private syncErrorPresentation(errorMessage: string | undefined): void {
		for (const error of findFieldErrorElements(this)) {
			setTextIfChanged(error, errorMessage ?? '');
			error.hidden = !errorMessage;
			if (errorMessage) error.removeAttribute('hidden');
		}
	}

	private publishFieldContext(next: FieldContextValue): void {
		const previous = this.fieldProvider.getContext();
		if (isSameFieldContext(previous, next)) return;
		this.fieldProvider.setContext(next);
	}
}

/** Assigning `textContent` is a mutation even for the same text, so write only on a change. */
function setTextIfChanged(element: HTMLElement, text: string): void {
	if (element.textContent !== text) {
		element.textContent = text;
	}
}

function isSameFieldContext(previous: FieldContextValue, next: FieldContextValue): boolean {
	return (
		previous.controlId === next.controlId &&
		previous.descriptionId === next.descriptionId &&
		previous.errorId === next.errorId &&
		previous.labelId === next.labelId &&
		previous.describedBy === next.describedBy &&
		previous.error === next.error &&
		previous.invalid === next.invalid &&
		previous.required === next.required
	);
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-field': RuiField;
	}
}
