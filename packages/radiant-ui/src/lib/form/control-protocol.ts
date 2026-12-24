import type { NativeValidity } from './form-state-store';
import { moveFocus } from './program-focus';
import type { FieldControlValidity } from './types';

export const RUI_CONTROL_ATTR = 'data-rui-control';
export const RUI_FIELD_MANAGED_ATTR = 'data-rui-field-managed';
export const RUI_FIELD_LABEL_ATTR = 'data-rui-field-label';
export const RUI_FIELD_DESCRIPTION_ATTR = 'data-rui-field-description';
export const RUI_FIELD_ERROR_ATTR = 'data-rui-field-error';
export const RUI_FIELD_WARNING_ATTR = 'data-rui-field-warning';

/**
 * Bubbling, composed event a control host dispatches on itself when it connects.
 *
 * @remarks A `rui-field` listens for it to seed a control that appeared after the field
 * registered, from the value the form holds, and to report its validity. Every Radiant
 * control host dispatches it from `onConnected`, and a third-party host registered with
 * `registerFieldControl` must dispatch it too (call {@link announceControlConnect}). A
 * native `<input>`, `<select>` or `<textarea>` marked `data-rui-control` announces nothing,
 * so it must already be inside its field when the field connects; one inserted later is
 * picked up on the field's next sync.
 */
export const RUI_CONTROL_CONNECT_EVENT = 'rui-control-connect';

/**
 * Dispatch {@link RUI_CONTROL_CONNECT_EVENT} from a control host that just connected, or from a part a host added inside
 * itself, which only makes the field repaint.
 */
export function announceControlConnect(host: HTMLElement): void {
	host.dispatchEvent(new CustomEvent(RUI_CONTROL_CONNECT_EVENT, { bubbles: true, composed: true }));
}
export const RUI_FIELD_ERROR_CONTROLLED_ATTR = 'data-rui-field-error-controlled';
export const RUI_FIELD_DEFAULT_VALUE_ATTR = 'data-default-value';
export const RUI_FORM_DEFAULT_VALUES_ATTR = 'data-default-values';
export const RUI_ARIA_TARGET_ATTR = 'data-rui-aria-target';
export const RUI_ARIA_TARGETS_ATTR = 'data-rui-aria-targets';
const FIELD_COLUMN_SELECTOR = '[data-ref="field"]';

function fieldControlSelector(): string {
	return `[${RUI_CONTROL_ATTR}], ${hostControlSelector()}`;
}

function hostControlSelector(): string {
	return Array.from(CONTROL_TAGS).join(', ');
}

/**
 * Presentational text controls (`RuiInput` / `RuiTextarea`) are real `<input>` / `<textarea>`
 * nodes marked with `data-rui-control`. Detect by tag name — never `instanceof HTMLInputElement`,
 * which is undefined under Radiant's Node light-DOM SSR shim.
 */
export function isNativeTextControl(node: Element): node is HTMLInputElement | HTMLTextAreaElement {
	return node.localName === 'input' || node.localName === 'textarea';
}

function isNativeInput(node: Element): node is HTMLInputElement {
	return node.localName === 'input';
}

function isNativeTextarea(node: Element): node is HTMLTextAreaElement {
	return node.localName === 'textarea';
}

function isNativeSelect(node: Element): node is HTMLSelectElement {
	return node.localName === 'select';
}

/**
 * Whether nothing but its attributes says what `host` holds: a custom element whose class is not defined yet, so it
 * cannot be told apart from a form-associated one, and which is no catalog control with {@link NativeInputs}.
 */
function isUnreadHost(host: HTMLElement): boolean {
	return (
		host.localName.includes('-') &&
		!CATALOG_CONTROLS.get(host.localName)?.native &&
		typeof customElements !== 'undefined' &&
		!customElements.get(host.localName)
	);
}

/** True when the constructor opted into the form-associated custom element lifecycle. */
function isFormAssociatedHost(host: HTMLElement): boolean {
	return Reflect.get(host.constructor, 'formAssociated') === true;
}

type FieldSlotHost = HTMLElement & { slottedElements?: Element[] };

export type FieldControlAdapter = {
	read: (host: HTMLElement) => unknown;
	write: (host: HTMLElement, value: unknown) => void;
	/** Effective disability when the host delegates it to members or uses custom state. */
	disabled?: (host: HTMLElement) => boolean;
	/**
	 * The control's own validity. Defaults, for a form-associated host, to its `validity.valid`
	 * and `validationMessage` properties; a host without them reports `undefined`.
	 */
	validity?: (host: HTMLElement) => FieldControlValidity | undefined;
	/**
	 * Which element dispatches the value events the field listens to. `host` (the default) is a
	 * control that dispatches `input` and `change` on itself after updating `value`. `members` is a
	 * wrapper or group whose own native inputs dispatch them, as `rui-checkbox` does. It does not decide where an
	 * edit is read: that is every native input the host owns.
	 */
	events?: 'host' | 'members';
};

/** The native inputs of a control's markup that hold its value, whether or not the control's module ever runs. */
type NativeInputs = {
	selector: string;
	read: (inputs: HTMLInputElement[], host: HTMLElement) => unknown;
	write: (input: HTMLInputElement, value: unknown) => void;
	/** Whether the first input's own validity is the control's. */
	validates?: boolean;
};

/**
 * What a field has to know of a catalog control before the control's module has run, as when `rui-field` upgrades
 * server-rendered markup first.
 */
type CatalogControl = {
	/** The part that carries the field's ARIA. The selectors are tried in order, so a generic one comes last. */
	aria?: readonly string[];
	/** Selects parts that each carry the field's ARIA while they are shown. */
	ariaParts?: string;
	/** The part that carries it when neither `aria` nor a marked control is there. */
	ariaFallback?: (host: HTMLElement) => HTMLElement | undefined;
	/** The ARIA part can carry no `aria-required` and holds no control that renders one, so a description says it. */
	describesRequired?: boolean;
	native?: NativeInputs;
};

const CHECKED: NativeInputs = {
	selector: 'input[type="checkbox"]',
	read: (inputs) => inputs.some(isChecked),
	write: (input, value) => {
		input.checked = Boolean(value);
	},
};

const CHECKED_VALUES: NativeInputs = {
	selector: 'input[type="checkbox"]',
	read: (inputs, host) => {
		const keepsDisabled = host.hasAttribute('disabled');
		return inputs
			.filter((input) => isChecked(input) && (keepsDisabled || !isDisabledElement(input)))
			.map((input) => input.value);
	},
	write: (input, value) => {
		const values = Array.isArray(value) ? value.map(String) : String(value ?? '').split(',');
		input.checked = values.some((item) => item.trim() === input.value);
	},
};

const CHECKED_RADIO_VALUE: NativeInputs = {
	selector: 'input[type="radio"]',
	read: (inputs) => inputs.find(isChecked)?.value ?? '',
	write: (input, value) => {
		input.checked = input.value === String(value ?? '');
	},
};

const NUMBER: NativeInputs = {
	selector: '[data-number-field-input]',
	read: ([input]) => {
		const number = input?.valueAsNumber ?? Number.NaN;
		return Number.isNaN(number) ? '' : number;
	},
	write: (input, value) => {
		input.value = String(value ?? '');
	},
	validates: true,
};

/**
 * The catalog controls, one row each. A new control needs a row here and an adapter in its own module.
 *
 * @remarks Until that module runs, a control with `native` inputs is read and written through them, and every other
 * one is found and reads its `value` attribute; the field seeds it when it upgrades. Kept small, as every app that
 * imports a field ships it.
 */
const CATALOG = {
	'rui-checkbox': { aria: ['input'], native: CHECKED },
	'rui-checkbox-group': {
		aria: ['[data-checkbox-group-root]'],
		describesRequired: true,
		native: CHECKED_VALUES,
	},
	'rui-combobox': { aria: ['[data-combobox-input]'] },
	'rui-date-field': {},
	'rui-date-input': {},
	'rui-date-range-picker': {},
	'rui-file-upload': { aria: ['input'] },
	'rui-knob': { aria: ['[data-knob-control]'] },
	'rui-listbox': {},
	'rui-number-field': { aria: ['[data-number-field-input]', 'input'], native: NUMBER },
	'rui-radio-group': {
		aria: ['[data-radio-group-root]'],
		ariaFallback: getSelectedRadio,
		native: CHECKED_RADIO_VALUE,
	},
	'rui-select': { aria: ['[data-select-trigger]'] },
	'rui-slider': { ariaParts: '[data-thumb]' },
	'rui-switch': { aria: ['input'], native: CHECKED },
	'rui-tag-group': { aria: ['[data-rui-managed-list]', '[data-tag-list]'], describesRequired: true },
	'rui-toggle-group': { aria: ['[data-ref="root"]'], describesRequired: true },
} satisfies Record<string, CatalogControl>;

const CATALOG_CONTROLS: ReadonlyMap<string, CatalogControl> = new Map(Object.entries(CATALOG));

/** Every tag a field treats as a control host. */
const CONTROL_TAGS = new Set<string>(CATALOG_CONTROLS.keys());

/** Whether a description has to say that `control` is required, as its ARIA target cannot. */
export function describesRequired(control: HTMLElement): boolean {
	return CATALOG_CONTROLS.get(control.localName)?.describesRequired ?? false;
}

/** Stands in for the adapter of a control with {@link NativeInputs} while its module has not run. */
function nativeInputAdapter({ selector, read, write, validates }: NativeInputs): FieldControlAdapter {
	const inputs = (host: HTMLElement) => Array.from(host.querySelectorAll<HTMLInputElement>(selector));
	return {
		events: 'members',
		read: (host) => read(inputs(host), host),
		write: (host, value) => {
			for (const input of inputs(host)) {
				write(input, value);
			}
		},
		disabled: (host) => {
			const members = inputs(host);
			return members.length > 0 && members.every(isDisabledElement);
		},
		validity: (host) => {
			const input = validates ? inputs(host)[0] : undefined;
			return input ? readValidity(input) : undefined;
		},
	};
}

const CONTROL_VALUE_ADAPTERS = new Map<string, FieldControlAdapter>();

/** The adapter registered for a tag, else {@link nativeInputAdapter} for a catalog control that can be read without one. */
function findControlAdapter(tag: string): FieldControlAdapter | undefined {
	const native = CATALOG_CONTROLS.get(tag)?.native;
	return CONTROL_VALUE_ADAPTERS.get(tag) ?? (native && nativeInputAdapter(native));
}

/** Whether no field nested inside `field` sits around `element`, which `field` then owns. */
function isOwnedBy(field: HTMLElement, element: Element): boolean {
	const nearest = element.closest('rui-field');
	return nearest === null || nearest === field;
}

/** The presentation column of this field, not of a field nested inside it. */
function findOwnFieldColumn(root: HTMLElement): HTMLElement | null {
	for (const column of root.querySelectorAll<HTMLElement>(FIELD_COLUMN_SELECTOR)) {
		if (isOwnedBy(root, column)) {
			return column;
		}
	}
	return null;
}

/** Search authored field content, including nodes Radiant has moved for hydration. */
function forEachFieldContentNode(root: HTMLElement, visit: (node: Element) => void): void {
	const slotHost = root as FieldSlotHost;
	const visited = new Set<Element>();
	const safeVisit = (node: Element) => {
		if (visited.has(node)) {
			return;
		}
		visited.add(node);
		visit(node);
	};

	for (const node of slotHost.slottedElements ?? []) {
		safeVisit(node);
	}

	const renderRoot = findOwnFieldColumn(root) ?? root;
	for (const child of Array.from(renderRoot.children)) {
		safeVisit(child);
	}
	for (const node of renderRoot.querySelectorAll('*')) {
		safeVisit(node);
	}

	for (const child of Array.from(root.children)) {
		safeVisit(child);
	}

	const shadow = root.shadowRoot;
	if (shadow) {
		for (const child of Array.from(shadow.children)) {
			safeVisit(child);
		}
	}
}

function queryFieldContent(root: HTMLElement, selector: string): HTMLElement | null {
	let found: HTMLElement | null = null;
	forEachFieldContentNode(root, (node) => {
		if (found || !(node instanceof HTMLElement)) {
			return;
		}
		const matches = node.matches(selector) ? [node] : Array.from(node.querySelectorAll<HTMLElement>(selector));
		found = matches.find((match) => isOwnedBy(root, match)) ?? null;
	});
	return found;
}

function pickPrimaryFieldControl(root: HTMLElement, candidates: HTMLElement[]): HTMLElement | null {
	const eligibleCandidates = candidates.filter((candidate) => isOwnedBy(root, candidate));
	if (eligibleCandidates.length === 0) {
		return null;
	}

	return (
		eligibleCandidates.find(
			(candidate) =>
				!eligibleCandidates.some((ancestor) => ancestor !== candidate && ancestor.contains(candidate)),
		) ?? null
	);
}

function collectFieldControls(root: HTMLElement): HTMLElement[] {
	const candidates: HTMLElement[] = [];
	forEachFieldContentNode(root, (node) => {
		if (node instanceof HTMLElement && node.matches(fieldControlSelector())) {
			candidates.push(node);
		}
	});
	return candidates;
}

function listFieldControlsInRenderTree(root: HTMLElement): HTMLElement[] {
	const renderRoot = findOwnFieldColumn(root);
	if (!renderRoot) {
		return [];
	}
	return Array.from(renderRoot.querySelectorAll<HTMLElement>(fieldControlSelector())).filter((el) =>
		root.contains(el),
	);
}

/**
 * The field control is the outermost matching node: a host such as `rui-select` wins over inner
 * `[data-rui-control]` markers and nested hosts.
 */
export function findFieldControl(root: HTMLElement): HTMLElement | null {
	const fromRenderTree = pickPrimaryFieldControl(root, listFieldControlsInRenderTree(root));
	if (fromRenderTree) {
		return fromRenderTree;
	}

	return pickPrimaryFieldControl(root, collectFieldControls(root));
}

/** Tags registered through {@link registerFieldControl}, as opposed to the catalog hosts. */
const REGISTERED_CONTROL_TAGS = new Set<string>();

/**
 * Register a custom host for `RuiField` discovery and value access. The host carries its own `name`, which the field
 * registers it under.
 *
 * @remarks Call `setValidity` before dispatching `input` and `change`, so change-time validation sees the new state.
 * A registered host that declares `data-rui-aria-target` or `data-rui-aria-targets` paints the field's ARIA
 * state onto its own target (`fieldAria` in a `render()` tree, `fieldAriaBindings` with `@bindTo`); the field no longer writes it (see {@link paintsOwnFieldAria}).
 * Both helpers also set {@link RUI_FIELD_MANAGED_ATTR} on the target, so a catalog control nested in the host never
 * relabels it.
 */
export function registerFieldControl(tagName: string, adapter: FieldControlAdapter): void {
	const tag = tagName.toLowerCase();
	CONTROL_TAGS.add(tag);
	CONTROL_VALUE_ADAPTERS.set(tag, adapter);
	REGISTERED_CONTROL_TAGS.add(tag);
}

/**
 * Give a catalog control its adapter, from the module that defines the host and before it defines it.
 *
 * @remarks Unlike {@link registerFieldControl} it leaves the field painting the host's ARIA, and it never replaces an
 * adapter a consumer registered for the tag, whichever of the two ran first.
 */
export function registerCatalogControl(tag: keyof typeof CATALOG, adapter: FieldControlAdapter): void {
	if (!REGISTERED_CONTROL_TAGS.has(tag)) {
		CONTROL_VALUE_ADAPTERS.set(tag, adapter);
	}
}

/**
 * Whether a control host paints the field's ARIA state onto its own target instead of receiving it from the field.
 *
 * @remarks True for a host registered with {@link registerFieldControl} that declares an ARIA target. The target
 * may not exist yet (the host renders it later), so the field cannot write to it; the host binds it from
 * `fieldContext` instead. Catalog hosts and native inputs keep the field's direct writes.
 */
export function paintsOwnFieldAria(host: HTMLElement): boolean {
	return (
		REGISTERED_CONTROL_TAGS.has(host.localName) &&
		(host.hasAttribute(RUI_ARIA_TARGET_ATTR) || host.hasAttribute(RUI_ARIA_TARGETS_ATTR))
	);
}

/** The ARIA targets a host declares that are rendered now. Unlike {@link getAriaControlTargets} it never falls back to the host. */
export function getDeclaredAriaTargets(control: HTMLElement): HTMLElement[] {
	return resolveDeclaredAriaTargets(control);
}

/**
 * Whether a bubbling `input` or `change` event is the value event of this field's control.
 *
 * @remarks A host control (the default) dispatches the events on itself, so only an event
 * whose `target` is the host counts. A wrapper or group (`events: 'members'`, such as
 * `rui-checkbox`) leaves them to its member native inputs, so a native input inside it
 * counts. Anything else is an inner part or a nested host, such as a date segment, a
 * combobox query input or a tag group inside a select. Light DOM cannot hide inner events
 * from a capture listener, so this check, not propagation, is the rule every consumer applies.
 */
export function isFieldValueEvent(root: HTMLElement, event: Event): boolean {
	const control = findFieldControl(root);
	const target = event.target;
	if (!control || !(target instanceof Element)) {
		return false;
	}
	if (findControlAdapter(control.localName)?.events !== 'members') {
		return target === control;
	}
	return isOwnedNativeControl(control, target);
}

function isNativeFormMember(node: Element): boolean {
	return isNativeInput(node) || isNativeTextarea(node) || isNativeSelect(node);
}

/**
 * Whether `node` is a native input, select or textarea `control` owns: one inside it that no host between them
 * keeps for itself.
 *
 * @remarks Ownership stops at the nearest host that reports its own value. A host between `node` and `control` passes
 * its inputs up only when its adapter declares `events: 'members'`, whose native inputs belong to the group around it,
 * as a checkbox does in a checkbox group.
 */
function isOwnedNativeControl(control: HTMLElement, node: Element): boolean {
	if (!control.contains(node) || !isNativeFormMember(node)) {
		return false;
	}
	const selector = hostControlSelector();
	let host = node.closest(selector);
	while (host !== null && host !== control) {
		if (findControlAdapter(host.localName)?.events !== 'members') {
			return false;
		}
		host = host.parentElement?.closest(selector) ?? null;
	}
	return true;
}

/**
 * The native elements whose own state says what a control holds: the control itself when it is one, else the
 * native inputs a host owns that carry its value, whatever events it reports its value with.
 *
 * @remarks Where to read an edit and which events count are separate questions: `events` answers only the second.
 * A form-associated host (`FormAssociatedElement`) holds its value in the element and restores it through its form
 * internals, so its inner inputs are parts of its interface, such as a search or query input, and never read: its
 * only edit signal is `:state(restored)`. A host that is not defined yet has not upgraded and cannot be told apart
 * from one, so nothing is read until it upgrades and announces itself, unless it is a catalog control with
 * {@link NativeInputs}, which hold its value already. Any other host carries its value in the native inputs it owns that the
 * protocol marks as controls (`data-rui-control`), plus every owned input of a host that declares `events: 'members'`.
 */
function nativeMembers(control: HTMLElement): HTMLElement[] {
	const host = resolveControlHost(control);
	if (host === control && isNativeFormMember(control)) {
		return [control];
	}
	if (isUnreadHost(host) || isFormAssociatedHost(host)) {
		return [];
	}
	const members = findControlAdapter(host.localName)?.events === 'members';
	return Array.from(host.querySelectorAll<HTMLElement>('input, select, textarea')).filter(
		(node) => (members || node.hasAttribute(RUI_CONTROL_ATTR)) && isOwnedNativeControl(host, node),
	);
}

/** A single select shows its first enabled option when none is marked selected, which is not a change. */
function isSelectEdited(select: HTMLSelectElement): boolean {
	const options: unknown = Reflect.get(select, 'options');
	if (!options || typeof options !== 'object' || !(Symbol.iterator in options)) {
		return false;
	}
	const list = Array.from(options as Iterable<HTMLOptionElement>);
	if (select.multiple) {
		return list.some((option) => option.selected !== option.defaultSelected);
	}
	const marked = list.filter((option) => option.defaultSelected);
	const expected =
		marked.at(-1) ?? (select.size > 1 ? undefined : list.find((option) => !option.matches(':disabled')));
	return list.some((option) => option.selected !== (option === expected));
}

/**
 * @remarks The minimal SSR DOM has no default state, so a property it lacks reads as `undefined`, which is never an
 * edit.
 */
function isMemberEdited(node: HTMLElement): boolean {
	if (isNativeSelect(node)) {
		return isSelectEdited(node);
	}
	const [current, declared] =
		isNativeInput(node) && (node.type === 'checkbox' || node.type === 'radio')
			? [Reflect.get(node, 'checked'), Reflect.get(node, 'defaultChecked')]
			: [Reflect.get(node, 'value'), Reflect.get(node, 'defaultValue')];
	return declared !== undefined && current !== declared;
}

/**
 * Whether the browser restored or autofilled a form-associated host, which marks itself `:state(restored)`.
 *
 * @remarks Reads as not restored where the platform has no `:state()` selector, as on the server and in older
 * browsers. The SSR DOM shim defines `CSS` without `supports`.
 */
function isRestoredHost(host: HTMLElement): boolean {
	return (
		typeof CSS !== 'undefined' &&
		typeof CSS.supports === 'function' &&
		CSS.supports('selector(:state(restored))') &&
		host.matches(':state(restored)')
	);
}

/**
 * The controls a form wrote through {@link writeControlValue}, each with whether the browser had restored it by then.
 *
 * @remarks Script cannot tell a typed value from one it assigned, so the record belongs to the control: a control a
 * form wrote and that moves to another field, or another store, is not read as edited there. It holds the host and
 * its native members, so a native input moved out of its host keeps it. A restore that comes after the write still
 * counts, as the browser restores a host while it upgrades, after the form seeded it unupgraded.
 */
const writtenControls = new WeakMap<HTMLElement, boolean>();

/**
 * Whether the visitor changed a control's native state from what its markup declared, which is what a browser form
 * resets to.
 *
 * @remarks What is read depends on the control:
 *
 * - A native input, select or textarea: its `value` against `defaultValue`, `checked` against `defaultChecked`, and a
 *   select's options against `defaultSelected`.
 * - A host that is not form-associated: the native inputs it owns that carry `data-rui-control`, whatever `events` its
 *   adapter declares, and every owned input of a host that declares `events: 'members'` (`rui-checkbox`,
 *   `rui-radio-group`, `rui-number-field`). A host with neither never reads as edited, so the form seeds it.
 * - A form-associated host (`FormAssociatedElement`: Slider, Date Input, Knob, Select, Combobox, Listbox, Tag Group):
 *   none of its inputs, such as a Select search or a Combobox query. It reads as edited only when the browser restored
 *   it (`:state(restored)`), as a native control keeps what the browser restored.
 * - A custom element that is not defined yet: nothing, until it upgrades, except a catalog Checkbox, Checkbox Group,
 *   Switch, Radio Group or Number Field, whose native inputs are read.
 *
 * A control the form already wrote through {@link writeControlValue} reads as edited only when the browser restored it
 * after that write, and a native input the form wrote is not read, wherever it moves.
 */
export function readControlEdited(control: HTMLElement): boolean {
	const host = resolveControlHost(control);
	const restored = isRestoredHost(host);
	const restoredAtWrite = writtenControls.get(host) ?? writtenControls.get(control);
	if (restoredAtWrite !== undefined) {
		return restored && !restoredAtWrite;
	}
	return restored || nativeMembers(control).some((node) => !writtenControls.has(node) && isMemberEdited(node));
}

export function readControlValue(control: HTMLElement): unknown {
	if (isNativeInput(control)) {
		const host = resolveControlHost(control);
		const adapter = host === control ? undefined : findControlAdapter(host.localName);
		if (adapter) {
			return adapter.read(host);
		}
		if (control.type === 'checkbox') {
			return control.checked;
		}
		if (control.type === 'number' || control.type === 'range') {
			return control.value === '' ? '' : Number(control.value);
		}
		return control.value;
	}

	if (isNativeTextarea(control)) {
		return control.value;
	}

	if (isNativeSelect(control)) {
		return control.multiple ? Array.from(control.selectedOptions, (option) => option.value) : control.value;
	}

	const host = resolveControlHost(control);
	return findControlAdapter(host.localName)?.read(host) ?? host.getAttribute('value') ?? '';
}

/** @remarks The SSR DOM has no `:disabled` pseudo-class and its elements are disconnected. */
export function isDisabledElement(host: HTMLElement): boolean {
	return Reflect.get(host, 'disabled') === true || (host.isConnected && host.matches(':disabled'));
}

/** Reads disability using the same host the field registers for its value. */
export function readControlDisabled(control: HTMLElement): boolean {
	const host = resolveControlHost(control);
	return isDisabledElement(host) || (findControlAdapter(host.localName)?.disabled?.(host) ?? false);
}

/**
 * Reads a native validity fact through the adapter or the control's validity properties.
 *
 * @remarks Returns `null` for a valid control or when validity is unavailable, and `undefined` when the control
 * cannot say yet: its element is not defined (see {@link isUnreadHost}), so no adapter is asked about it. Reads
 * properties without firing an `invalid` event.
 */
export function readControlValidity(control: HTMLElement): NativeValidity | null | undefined {
	const host = resolveControlHost(control);
	if (isUnreadHost(host)) {
		return undefined;
	}
	const adapter = findControlAdapter(host.localName);
	const validity = adapter?.validity ? adapter.validity(host) : readValidity(host);
	if (!validity || validity.valid) {
		return null;
	}
	return { type: validity.type ?? 'customError', params: validity.params, message: validity.message || undefined };
}

/** The validity of a native control or a form-associated host, read from its own `validity`. */
export function readValidity(host: HTMLElement): FieldControlValidity | undefined {
	const native = NATIVE_VALIDATED.has(host.localName);
	if (!native && !isFormAssociatedHost(host)) {
		return undefined;
	}
	if (native && Reflect.get(host, 'willValidate') === false) {
		return { valid: true };
	}
	const validity: unknown = Reflect.get(host, 'validity');
	if (typeof validity !== 'object' || validity === null) {
		return undefined;
	}
	const valid = Reflect.get(validity, 'valid');
	if (typeof valid !== 'boolean') {
		return undefined;
	}
	const message = Reflect.get(host, 'validationMessage');
	const text = typeof message === 'string' ? message : undefined;
	if (valid) {
		return { valid, message: text };
	}
	const type = failingFlag(validity);
	return { valid, type, params: native && type ? constraintParams(host, type) : undefined, message: text };
}

/**
 * The constraint a native control failed, so a message can say "at least 8 characters"
 * without parsing the browser's own text.
 *
 * @remarks `min`, `max` and `step` are numbers on number and range inputs and the attribute
 * text on other types, such as dates, whose bounds are not numbers. `step="any"` cannot
 * produce `stepMismatch`, so it never reaches a fact.
 */
function constraintParams(host: HTMLElement, flag: string): Record<string, unknown> | undefined {
	const read = (key: string): unknown => Reflect.get(host, key);
	const constraint = (key: 'min' | 'max' | 'step'): unknown => {
		const value = read(key);
		const numeric = read('type') === 'number' || read('type') === 'range';
		return numeric && typeof value === 'string' && value !== '' ? Number(value) : value;
	};
	switch (flag) {
		case 'tooShort':
			return { minLength: read('minLength') };
		case 'tooLong':
			return { maxLength: read('maxLength') };
		case 'rangeUnderflow':
			return { min: constraint('min') };
		case 'rangeOverflow':
			return { max: constraint('max') };
		case 'patternMismatch':
			return { pattern: read('pattern') };
		case 'stepMismatch':
			return { step: constraint('step') };
		case 'typeMismatch':
			return { inputType: read('type') };
		default:
			return undefined;
	}
}

/** Detected by tag name, like the other native controls, so it works where the DOM globals do not exist. */
const NATIVE_VALIDATED: ReadonlySet<string> = new Set(['input', 'textarea', 'select']);

const VALIDITY_FLAGS = [
	'valueMissing',
	'typeMismatch',
	'patternMismatch',
	'tooLong',
	'tooShort',
	'rangeUnderflow',
	'rangeOverflow',
	'stepMismatch',
	'badInput',
	'customError',
] as const;

function failingFlag(validity: object): string | undefined {
	return VALIDITY_FLAGS.find((flag) => Reflect.get(validity, flag) === true);
}

const FOCUSABLE =
	'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])';

const CHECKED_RADIO = 'input[type="radio"]:checked:not([disabled])';

/**
 * Move focus into a field's control.
 *
 * @remarks Focuses the ARIA target, or, when that is a container that cannot take
 * focus such as a checkbox or radio group, its checked radio, else its first enabled focusable descendant.
 */
export function focusFieldControl(control: HTMLElement): void {
	const target = getAriaControlTarget(control);
	const focusable = target.matches(FOCUSABLE)
		? target
		: (target.querySelector<HTMLElement>(CHECKED_RADIO) ?? target.querySelector<HTMLElement>(FOCUSABLE));
	moveFocus(focusable ?? target);
}

/** A multiple select takes a list of values, or one value as a list of one; a single select takes one. */
function writeSelectValue(control: HTMLSelectElement, value: unknown): void {
	if (!control.multiple) {
		control.value = value == null ? '' : String(value);
		return;
	}
	const chosen = new Set(
		Array.isArray(value) ? value.map(String) : value == null || value === '' ? [] : [String(value)],
	);
	for (const option of control.options) {
		option.selected = chosen.has(option.value);
	}
}

/**
 * Writes a value into a control through its adapter or its native property.
 *
 * @remarks Records the control and its native members as written, so {@link readControlEdited} no longer reads them
 * as the visitor's. The record is made before the write, for what the write itself triggers, and again after it, for
 * an adapter that replaced an input while writing.
 */
export function writeControlValue(control: HTMLElement, value: unknown): void {
	const host = resolveControlHost(control);
	const restored = isRestoredHost(host);
	recordWritten(host, control, restored);
	assignControlValue(control, value);
	recordWritten(host, control, restored);
}

/**
 * @remarks The members come from the host, which outlives an input an adapter replaces. An unread host (see
 * {@link isUnreadHost}) has had only its attributes written, so it is not recorded: it is read once it upgrades.
 */
function recordWritten(host: HTMLElement, control: HTMLElement, restored: boolean): void {
	if (isUnreadHost(host)) {
		return;
	}
	for (const node of [host, control, ...nativeMembers(host)]) {
		writtenControls.set(node, restored);
	}
}

function assignControlValue(control: HTMLElement, value: unknown): void {
	const host = resolveControlHost(control);
	if (isNativeInput(control)) {
		const adapter = host === control ? undefined : findControlAdapter(host.localName);
		if (adapter) {
			adapter.write(host, value);
			return;
		}
		if (control.type === 'checkbox') {
			control.checked = Boolean(value);
			return;
		}
		control.value = value == null ? '' : String(value);
		return;
	}

	if (isNativeTextarea(control)) {
		control.value = value == null ? '' : String(value);
		return;
	}

	if (isNativeSelect(control)) {
		writeSelectValue(control, value);
		return;
	}

	findControlAdapter(host.localName)?.write(host, value);
}

function resolveControlHost(control: HTMLElement): HTMLElement {
	if (control.hasAttribute(RUI_CONTROL_ATTR)) {
		const host = control.closest(hostControlSelector()) as HTMLElement | null;
		return host ?? control;
	}
	return control;
}

export function findFieldLabel(root: HTMLElement): HTMLLabelElement | null {
	return queryFieldContent(root, `[${RUI_FIELD_LABEL_ATTR}]`) as HTMLLabelElement | null;
}

export function findFieldDescription(root: HTMLElement): HTMLElement | null {
	return queryFieldContent(root, `[${RUI_FIELD_DESCRIPTION_ATTR}]`);
}

export function findFieldError(root: HTMLElement): HTMLElement | null {
	const all = findFieldErrorElements(root);
	return all[0] ?? null;
}

function isControlledFieldError(node: HTMLElement): boolean {
	return node.hasAttribute(RUI_FIELD_ERROR_CONTROLLED_ATTR);
}

/** The regions that show a field's warning, in document order. */
export function findFieldWarningElements(root: HTMLElement): HTMLElement[] {
	return Array.from(root.querySelectorAll<HTMLElement>(`[${RUI_FIELD_WARNING_ATTR}]`)).filter((node) =>
		isOwnedBy(root, node),
	);
}

/**
 * Every error region the field owns (handles duplicate copies of slotted content).
 *
 * @remarks Skips controlled regions, whose content and visibility belong to their author; see
 * {@link findControlledFieldErrors}.
 */
export function findFieldErrorElements(root: HTMLElement): HTMLElement[] {
	return collectFieldErrorRegions(root).filter((node) => !isControlledFieldError(node));
}

/** Error regions in the field whose content the author controls with `RuiFieldError`'s `error` prop. */
export function findControlledFieldErrors(root: HTMLElement): HTMLElement[] {
	return collectFieldErrorRegions(root).filter(isControlledFieldError);
}

function collectFieldErrorRegions(root: HTMLElement): HTMLElement[] {
	const selector = `[${RUI_FIELD_ERROR_ATTR}]`;
	const ownRegions = (parent: ParentNode) =>
		Array.from(parent.querySelectorAll<HTMLElement>(selector)).filter((el) => isOwnedBy(root, el));

	const renderRoot = findOwnFieldColumn(root);
	if (renderRoot) {
		const inRender = ownRegions(renderRoot);
		if (inRender.length > 0) {
			return inRender;
		}
	}
	const fromDom = ownRegions(root);
	if (fromDom.length > 0) {
		return fromDom;
	}
	const single = queryFieldContent(root, selector);
	return single && isOwnedBy(root, single) ? [single] : [];
}

/**
 * The name a control carries, which is the key its field registers it under.
 *
 * @remarks The name lives on the control and a field only reads it: the control's own `name` property, then its
 * `name` attribute. A group host carries the name of the group; the group supplies that name to its members.
 * `''` when the control has none or there is no control.
 */
export function readControlName(control: HTMLElement | null): string {
	if (!control) {
		return '';
	}
	const own = Reflect.get(control, 'name');
	return ((typeof own === 'string' && own) || control.getAttribute('name') || '').trim();
}

/**
 * Whether a radio is selected, in the browser and under the minimal SSR DOM.
 *
 * @remarks
 * The minimal SSR DOM rejects pseudo-classes, so `input:checked` throws a `SyntaxError`
 * server-side, and it has no `checked` property — state lives only on the attribute.
 * In the browser the property is authoritative: after a user selects a different radio the
 * `checked` attribute still marks the originally-rendered one, so the property must win.
 * Read via `Reflect.get` so the missing SSR property is an explicit `undefined`, not a
 * typed-as-boolean that happens to be nullish.
 *
 * @see `packages/radiant/src/server/README.md` — SSR gap registry (selector post-filters).
 */
function isChecked(input: HTMLInputElement): boolean {
	const checked = Reflect.get(input, 'checked');
	return typeof checked === 'boolean' ? checked : input.hasAttribute('checked');
}

function resolveDeclaredAriaTarget(control: HTMLElement): HTMLElement | null {
	const multi = control.getAttribute(RUI_ARIA_TARGETS_ATTR);
	if (multi) {
		const firstSelector = multi.split(',')[0]?.trim();
		if (firstSelector) {
			return control.querySelector<HTMLElement>(firstSelector);
		}
	}

	const single = control.getAttribute(RUI_ARIA_TARGET_ATTR);
	if (single) {
		return control.querySelector<HTMLElement>(single);
	}

	return null;
}

function resolveDeclaredAriaTargets(control: HTMLElement): HTMLElement[] {
	const multi = control.getAttribute(RUI_ARIA_TARGETS_ATTR);
	if (multi) {
		return multi
			.split(',')
			.map((selector) => selector.trim())
			.filter((selector) => selector !== '')
			.map((selector) => control.querySelector<HTMLElement>(selector))
			.filter((node): node is HTMLElement => node != null);
	}

	const single = control.getAttribute(RUI_ARIA_TARGET_ATTR);
	if (single) {
		const target = control.querySelector<HTMLElement>(single);
		return target ? [target] : [];
	}

	return [];
}

/** The first part of a catalog control that its `aria` selectors find. */
function findAriaPart(control: HTMLElement): HTMLElement | null {
	for (const selector of CATALOG_CONTROLS.get(control.localName)?.aria ?? []) {
		const part = control.querySelector<HTMLElement>(selector);
		if (part) {
			return part;
		}
	}
	return null;
}

/** The shown `ariaParts` of a catalog control, or the control while it has none, and `null` for any other control. */
function findAriaParts(control: HTMLElement): HTMLElement[] | null {
	const selector = CATALOG_CONTROLS.get(control.localName)?.ariaParts;
	if (!selector) {
		return null;
	}
	const shown = Array.from(control.querySelectorAll<HTMLElement>(selector)).filter(
		(part) => !part.hasAttribute('hidden'),
	);
	return shown.length > 0 ? shown : [control];
}

/**
 * Element that receives `id`, `aria-invalid`, and `aria-describedby` from Field.
 *
 * @remarks A host with an ARIA target of its own (`rui-combobox`'s query input) gets that element, never another
 * marked control nested in it, such as an input in its popup.
 */
export function getAriaControlTarget(control: HTMLElement): HTMLElement {
	if (isNativeTextControl(control)) {
		return control;
	}

	const declared = resolveDeclaredAriaTarget(control);
	if (declared) {
		return declared;
	}

	if (control.hasAttribute(RUI_CONTROL_ATTR)) {
		return control;
	}

	const part = findAriaParts(control)?.[0] ?? findAriaPart(control);
	if (part) {
		return part;
	}

	const marked = control.querySelector<HTMLElement>(`[${RUI_CONTROL_ATTR}]`);
	if (marked) {
		return marked;
	}

	return CATALOG_CONTROLS.get(control.localName)?.ariaFallback?.(control) ?? control;
}

function getSelectedRadio(control: HTMLElement): HTMLInputElement | undefined {
	const radios = control.querySelectorAll<HTMLInputElement>('input[type="radio"]');
	return Array.from(radios).find(isChecked) ?? radios[0];
}

/**
 * The roles of an ARIA target that name a set of controls and support neither `aria-invalid` nor `aria-required`
 * (WAI-ARIA 1.2), so assistive technology ignores a state written on them.
 */
const ARIA_FIELD_STATE_UNSUPPORTED_ROLES: ReadonlySet<string> = new Set(['group', 'list']);

/**
 * Whether an element with this `role` can carry `aria-invalid` and `aria-required` for assistive technology.
 *
 * @remarks Decided by the explicit `role` alone: `group` and `list` do not support them; an element with no role, or
 * any other role (`radiogroup`, `combobox`, `slider`, a native input), does. `radiogroup` is a group of controls
 * that supports both, so a radio group keeps them on its root. Both `rui-field` and `fieldAria` apply this
 * one rule, so a host that paints its own ARIA and the field agree.
 */
export function supportsAriaFieldState(role: string | null | undefined): boolean {
	return role == null || !ARIA_FIELD_STATE_UNSUPPORTED_ROLES.has(role.trim().toLowerCase());
}

/**
 * The native controls (`input`, `select`, `textarea`, hidden inputs excluded) an ARIA target holds.
 *
 * @remarks Where `rui-field` puts the invalid state when the target's own role does not support `aria-invalid`: each
 * checkbox of a `role="group"` is announced invalid while the group keeps naming and describing them. Rendered parts
 * are not native controls: the date input marks its own segments from `fieldContext`.
 */
export function getHeldNativeControls(target: HTMLElement): HTMLElement[] {
	return Array.from(target.querySelectorAll<HTMLElement>('input, select, textarea')).filter(
		(control) => control.getAttribute('type') !== 'hidden',
	);
}

/** Focusable surfaces that Field should wire `aria-invalid` / `aria-describedby` onto. */
export function getAriaControlTargets(control: HTMLElement): HTMLElement[] {
	const declared = resolveDeclaredAriaTargets(control);
	if (declared.length > 0) {
		return declared;
	}

	return findAriaParts(control) ?? [getAriaControlTarget(control)];
}
