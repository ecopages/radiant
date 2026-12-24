import { isNativeTextControl, RUI_FIELD_MANAGED_ATTR } from '@/lib/form/control-protocol';
import { needsUniqueId, uniqueId } from '@/lib/unique-id';

/** Tracks the fallback so clearing the host's label prop preserves a target's authored name. */
const managedFallbacks = new WeakMap<HTMLElement, string>();

export type FieldLabelSyncOptions = {
	label: string;
	labelId: string;
};

/** Finds the visible label associated with a composed field control. */
export function findAssociatedLabel(owner: HTMLElement): HTMLLabelElement | null {
	const previous = owner.previousElementSibling;
	if (previous?.tagName.toLowerCase() === 'label') {
		return previous as HTMLLabelElement;
	}

	return owner.parentElement?.querySelector<HTMLLabelElement>('[data-rui-field-label]') ?? null;
}

/** A host that may expose `ElementInternals.labels`, as `FormAssociatedElement.labels` does. */
export type LabelledHost = HTMLElement & { readonly labels?: NodeList };

/**
 * The ids of the `<label>` elements associated with a form-associated host through
 * `ElementInternals.labels` (`<label for="host-id">`, or a `<label>` ancestor), giving each
 * label without an id one. Empty for a host that is not form-associated, and during server
 * rendering, where `labels` is `undefined`.
 *
 * @remarks The one place a host's own labels are read, so every sync that writes
 * `aria-labelledby` includes them and none wipes them. It reads no DOM global, so it runs on the
 * server. `ElementInternals.labels` holds only `<label>` elements, which the cast states.
 */
export function hostLabelIds(owner: LabelledHost): string[] {
	const labels = owner.labels as NodeListOf<HTMLLabelElement> | undefined;
	if (!labels) {
		return [];
	}
	return Array.from(labels, (label) => {
		if (!label.id) {
			label.id = uniqueId('rui-host-label');
		}
		return label.id;
	});
}

/**
 * Names inner parts with a host's own labels, for a host with no composed control to hand to
 * {@link syncFieldLabel}: a slider thumb, a knob, a date group.
 *
 * @remarks A part that carries its own `aria-label` (a range thumb's minimum or maximum) keeps
 * naming itself by listing its own id after the labels, so the labels add to its name instead of
 * replacing it. Hosts add no role or ARIA state of their own, which would duplicate the part's.
 */
export function forwardHostLabels(owner: LabelledHost, targets: Iterable<HTMLElement>): void {
	const ids = hostLabelIds(owner);
	if (ids.length === 0) {
		return;
	}
	for (const target of targets) {
		const names = target.hasAttribute('aria-label')
			? [...ids, target.id || (target.id = uniqueId('rui-label-target'))]
			: ids;
		target.setAttribute('aria-labelledby', names.join(' '));
	}
}

/**
 * Whether a `<label for>` can name the element: an HTML labelable element (`button`, `input` except `type="hidden"`,
 * `meter`, `output`, `progress`, `select`, `textarea`) or a defined form-associated custom element.
 *
 * @remarks A `for` that names anything else (the `div` of a select trigger, the `role="group"` root of a checkbox group)
 * is invalid HTML and leaves `label.control` null. An undefined custom element is not labelable yet, and the
 * server has no registry, so no custom element is labelable there.
 */
export function isLabelable(element: Element): boolean {
	switch (element.localName) {
		case 'button':
		case 'meter':
		case 'output':
		case 'progress':
		case 'select':
		case 'textarea':
			return true;
		case 'input':
			return element.getAttribute('type')?.toLowerCase() !== 'hidden';
		default:
			return (
				element.localName.includes('-') &&
				typeof customElements !== 'undefined' &&
				Reflect.get(customElements.get(element.localName) ?? {}, 'formAssociated') === true
			);
	}
}

const writtenFor = new WeakMap<HTMLLabelElement, string>();

/**
 * Points the label's `for` at `target` when it is labelable, and otherwise takes back a `for` this function wrote
 * earlier.
 *
 * @remarks A `for` the author set is never removed, and `null` for a target that is not there yet takes back a `for`
 * written earlier. A target that is not labelable is named by `aria-labelledby` (see {@link bindVisibleLabel}) and found
 * on a label press by {@link focusTargetOnLabelPress}, so it needs no `for`. It reads and writes the `for` attribute,
 * not `htmlFor`, which the server DOM shim lacks, so a server render keeps the author's `for` as the browser does.
 *
 * @param id - The id to write, for a target that has none yet. Defaults to `target.id`.
 */
export function pointLabelAt(label: HTMLLabelElement, target: HTMLElement | null, id = target?.id ?? ''): void {
	if (target && id && isLabelable(target)) {
		label.setAttribute('for', id);
		writtenFor.set(label, id);
		return;
	}
	if (writtenFor.get(label) === label.getAttribute('for')) {
		label.removeAttribute('for');
	}
	writtenFor.delete(label);
}

/**
 * The element with `id` in the tree the label is in, or `null`.
 *
 * @remarks The root is told apart by `nodeType`, not `instanceof ShadowRoot`: the field syncs its label during server
 * rendering, where the DOM shim defines no `ShadowRoot`. A `DocumentFragment` covers a shadow root.
 */
export function findElementInLabelRoot(label: HTMLLabelElement, id: string): HTMLElement | null {
	const root = label.getRootNode();
	const found =
		root.nodeType === Node.DOCUMENT_NODE || root.nodeType === Node.DOCUMENT_FRAGMENT_NODE
			? (root as Document | DocumentFragment).getElementById(id)
			: null;
	return found instanceof HTMLElement ? found : null;
}

const pressFocusedLabels = new WeakSet<HTMLLabelElement>();
const pressFallbacks = new WeakMap<HTMLLabelElement, () => HTMLElement | null>();

/**
 * The targets that name a set of controls, as a `<legend>` does, rather than being one control: a `fieldset` and the
 * `group`, `radiogroup` and `list` roles (the checkbox group, the radio group, the date input and the tag list).
 */
const GROUP_TARGET_SELECTOR = 'fieldset, [role="group"], [role="radiogroup"], [role="list"]';

/**
 * The interactive content a label may hold, whose own press the label does not activate: the HTML list of interactive
 * content, plus an editable or focusable element.
 */
const INTERACTIVE_CONTENT_SELECTOR = [
	'a[href]',
	'audio[controls]',
	'button',
	'details',
	'embed',
	'iframe',
	'img[usemap]',
	'input:not([type="hidden"])',
	'label',
	'select',
	'textarea',
	'video[controls]',
	'summary',
	'[contenteditable]:not([contenteditable="false"])',
	'[tabindex]',
].join(', ');

/**
 * Whether `aria-disabled` makes the element disabled: the nearest explicit value on it or an ancestor decides, and the
 * walk crosses shadow roots to their hosts.
 *
 * @remarks The state applies to the descendants of the element that declares it, so `closest()`, which stops at a
 * shadow root, would miss a disabled host around a field rendered in its shadow root, and an explicit
 * `aria-disabled="false"` on the target keeps it enabled, as the browser exposes it.
 */
function isAriaDisabled(element: Element): boolean {
	let node: Element | null = element;
	while (node) {
		const value = node.getAttribute('aria-disabled');
		if (value === 'true') return true;
		if (value === 'false') return false;
		const root = node.getRootNode();
		node = node.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
	}
	return false;
}

/**
 * Makes pressing a label focus its target, when that is one focusable control the browser does not focus from a label.
 *
 * @remarks The target is the element the label's `for` names, or, when the label has no `for` (a target that is not
 * labelable gets none, see {@link pointLabelAt}), the element `getTarget` returns. Calling it again for the same label
 * replaces `getTarget` and adds no listener. A label whose `for` names a labelable element has a `control`, which the
 * browser focuses itself, so the press is left to it (and a disabled native control stays unfocused). A browser moves
 * focus on a label press only to a labelable element (a native control or a form-associated host), so a focusable
 * `div`, such as the combobox surface of a select, would otherwise do nothing, and a press on it while the user is in
 * the field would end the visit. A target that is not in the tab order (a disabled select trigger has `tabIndex` -1)
 * is left alone too.
 *
 * A group target is never focused, whatever its own `tabIndex`: its label names the group, like a `<legend>`, and
 * focusing a member would be a guess about which one. The role says which a target is, so there is one rule for a
 * catalog host and for a host that declares its own ARIA target, and a group that later carries a roving `tabIndex`
 * on its root keeps the behaviour. The target is read at press time, so one listener per label follows a changed `for`,
 * `getTarget` or role. As a native label does, a press on interactive content inside the label (a link, a button) is
 * left to that content, and a target that `aria-disabled` disables (see {@link isAriaDisabled}) is not focused.
 *
 * A press whose default was prevented on the label or below it does nothing. A native label also honours a cancel
 * from an ancestor's handler, which runs after this listener; this one cannot wait for it, because the field's visit
 * (`FocusWithinController`) settles one task after the click, so the focus has to move inside the click's task, and a
 * listener on the window, which would run last, is skipped by any ancestor that stops the click, as popovers and
 * dialogs do.
 */
export function focusTargetOnLabelPress(label: HTMLLabelElement, getTarget?: () => HTMLElement | null): void {
	if (getTarget) {
		pressFallbacks.set(label, getTarget);
	}
	if (pressFocusedLabels.has(label)) {
		return;
	}
	pressFocusedLabels.add(label);
	label.addEventListener('click', (event) => {
		if (event.defaultPrevented || label.control) {
			return;
		}
		const pressed = event.target instanceof Element ? event.target.closest(INTERACTIVE_CONTENT_SELECTOR) : null;
		if (pressed && pressed !== label && label.contains(pressed)) {
			return;
		}
		const target = label.htmlFor
			? findElementInLabelRoot(label, label.htmlFor)
			: (pressFallbacks.get(label)?.() ?? null);
		if (target && target.tabIndex >= 0 && !isAriaDisabled(target) && !target.matches(GROUP_TARGET_SELECTOR)) {
			target.focus();
		}
	});
}

/**
 * Points a visible label at a composed control and prefers it over `aria-label`.
 *
 * @remarks The label's `for` is the control's `id`, so give the control its id first.
 */
export function bindVisibleLabel(
	label: HTMLLabelElement,
	control: HTMLElement,
	options: { labelId: string; extraLabelIds?: readonly string[] },
): void {
	if (needsUniqueId(label)) {
		label.id = options.labelId;
	}
	if (!label.getAttribute('for')) {
		pointLabelAt(label, control);
	}
	control.setAttribute('aria-labelledby', [label.id, ...(options.extraLabelIds ?? [])].join(' '));
	control.removeAttribute('aria-label');
	focusTargetOnLabelPress(label, () => control);
}

function applyManagedFallback(control: HTMLElement, label: string, hasVisibleLabel: boolean): void {
	if (label && !hasVisibleLabel) {
		control.setAttribute('aria-label', label);
		managedFallbacks.set(control, label);
		return;
	}
	if (hasVisibleLabel || managedFallbacks.get(control) === control.getAttribute('aria-label')) {
		control.removeAttribute('aria-label');
	}
	managedFallbacks.delete(control);
}

/**
 * Removes the `aria-labelledby` a field wrote for a visible label that has since gone, and applies the control's
 * `label` fallback in its place.
 *
 * @remarks A native text control is named by its `<label for>`, so it is left alone.
 */
export function releaseVisibleLabel(control: HTMLElement, label: string): void {
	if (isNativeTextControl(control)) {
		return;
	}
	control.removeAttribute('aria-labelledby');
	applyManagedFallback(control, label, false);
}

/**
 * Binds a visible label or applies the control's `label` fallback. The control needs its `id` before this, as for
 * {@link bindVisibleLabel}.
 *
 * @remarks The field owns `aria-labelledby` on managed targets. The control supplies `aria-label` while
 * the target has no visible label, including a native label linked with `for`.
 *
 * The associated label can also be one of the host's own labels (`<label for="host-id">`
 * directly before the host), so its id is left out of the extra host ids to name the control by
 * each label once.
 */
export function syncFieldLabel(owner: LabelledHost, control: HTMLElement | null, options: FieldLabelSyncOptions): void {
	if (!control) {
		return;
	}
	if (control.hasAttribute(RUI_FIELD_MANAGED_ATTR)) {
		const hasVisibleLabel =
			control.hasAttribute('aria-labelledby') ||
			(isNativeTextControl(control) && Boolean(control.labels?.length));
		applyManagedFallback(control, options.label, hasVisibleLabel);
		return;
	}

	const hostIds = hostLabelIds(owner);
	const labelElement = findAssociatedLabel(owner);
	if (labelElement) {
		const extraLabelIds = hostIds.filter((id) => id !== labelElement.id);
		bindVisibleLabel(labelElement, control, { ...options, extraLabelIds });
		return;
	}

	if (hostIds.length > 0) {
		control.setAttribute('aria-labelledby', hostIds.join(' '));
		control.removeAttribute('aria-label');
		return;
	}

	if (options.label) {
		control.setAttribute('aria-label', options.label);
		control.removeAttribute('aria-labelledby');
		return;
	}

	control.removeAttribute('aria-label');
	control.removeAttribute('aria-labelledby');
}
