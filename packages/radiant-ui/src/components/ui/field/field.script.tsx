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
	isFieldValueEvent,
	readControlName,
	RUI_CONTROL_CONNECT_EVENT,
	RUI_FIELD_DEFAULT_VALUE_ATTR,
} from '@/lib/form/control-protocol';
import { formContext, type FormContextValue } from '@/lib/form/form-context';
import type { FieldRules, FormFieldHandle } from '@/lib/form/types';
import { createEventListenerController } from '../../../controllers/event-listener-controller';
import { createMutationController } from '../../../controllers/mutation-controller';
import { warnOnceInDevelopment } from '@ecopages/radiant/helpers/dev-warnings';
import { fieldContext } from './field-context';
import { createControlAccess } from './field-control-access';
import { parseJson, readServerRules, toHydrationRules } from './field-hydration';
import { FieldPresenter } from './field-presenter';
import { FieldVisit } from './field-visit';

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

	private readonly presenter = new FieldPresenter(this, () => this.fieldProvider);
	private readonly visit = new FieldVisit(this, {
		getRegistration: () => this.registration,
		getStore: () => this.currentFormContext?.store,
		onEnter: () => this.registerIfNamed(),
	});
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
					invalid: this.invalid || Boolean(this.error),
				}),
			'beforeAuthoredChildren',
		);
		registerSsrPreparationCallback(this, () => {
			this.fieldProvider.setContext({ rules: this.readFieldRules() });
			this.syncField();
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
		const server = readServerRules(this);
		if (server?.rules) {
			this.fieldProvider.setContext({ rules: server.rules });
		}
		this.serverRulesAdopted = server !== undefined;
		return this.serverRulesAdopted;
	}

	override disconnectedCallback(): void {
		this.visit.leave();
		this.watchName(null);
		this.presenter.disconnect();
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
		return parseJson(this.defaultValueData ?? this.getAttribute(RUI_FIELD_DEFAULT_VALUE_ATTR));
	}

	private isRequired(): boolean {
		return this.required || Boolean(this.readFieldRules()?.required);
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
			warnOnceInDevelopment(`rui-field:unnamed:${this.presenter.uid}`, () => {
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
			this.registration = actions.register({
				...createControlAccess(this),
				rules: this.readFieldRules(),
				getRules: () => this.readFieldRules(),
				defaultValue: this.readDefaultValue(),
			});
		} finally {
			this.registering = false;
		}
		this.syncField();
		this.visit.enterIfFocused();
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
		this.visit.followStore();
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
	 * The key the field reads its presentation under: the one the form holds its registration under, and the control's
	 * name while there is none, as during server rendering.
	 */
	private presentationKey(controlHost: HTMLElement | null): string {
		return this.registration?.name || readControlName(controlHost);
	}

	/** Paints the field from the form's presentation and its own props, and changes no registration. */
	private syncField(): void {
		const control = findFieldControl(this);
		this.watchName(control);
		const key = this.presentationKey(control);
		const fields = this.currentFormContext?.fields;
		const state = key && fields && Object.hasOwn(fields, key) ? fields[key] : undefined;
		this.presenter.paint(control, {
			error: this.error || state?.error,
			warning: state?.warning,
			invalid: this.invalid || Boolean(this.error) || Boolean(state?.invalid),
			required: this.isRequired(),
			requiredText: this.requiredText ?? 'Required',
		});
	}

	private syncControlToForm(): void {
		this.registerIfNamed();
		this.registration?.change();
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-field': RuiField;
	}
}
