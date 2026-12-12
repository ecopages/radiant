import { isNativeTextControl, RUI_FIELD_MANAGED_ATTR } from '@/lib/form/control-protocol';
import { uniqueId } from '@/lib/unique-id';

/** Tracks the fallback so clearing the host's label prop preserves a target's authored name. */
const managedFallbacks = new WeakMap<HTMLElement, string>();

export type FieldLabelSyncOptions = {
	controlId: string;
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

const pressFocusedLabels = new WeakSet<HTMLLabelElement>();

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
 * Makes pressing a label focus the element its `for` names, when that element is one focusable control the browser
 * does not focus from a label.
 *
 * @remarks A browser moves focus on a label press only to a labelable element (a native control or a
 * form-associated host), so a label whose `for` is a focusable `div`, such as the combobox surface of a select, would
 * otherwise do nothing, and a press on it while the user is in the field would end the visit. A labelable target is
 * left to the browser, which also keeps a disabled native control unfocused. A target that is not in the tab order
 * (a disabled select trigger has `tabIndex` -1) is left alone too.
 *
 * A group target is never focused, whatever its own `tabIndex`: its label names the group, like a `<legend>`, and
 * focusing a member would be a guess about which one. The role says which a target is, so there is one rule for a
 * catalog host and for a host that declares its own ARIA target, and a group that later carries a roving `tabIndex`
 * on its root keeps the behaviour. The target is read at press time, so one listener per label follows a changed `for`
 * or role. As a native label does, a press on interactive content inside the label (a link, a button) is left to that
 * content, and a target that `aria-disabled` disables (see {@link isAriaDisabled}) is not focused. Calling it again for the same label adds nothing.
 *
 * A press whose default was prevented on the label or below it does nothing. A native label also honours a cancel
 * from an ancestor's handler, which runs after this listener; this one cannot wait for it, because the field's visit
 * (`FocusWithinController`) settles one task after the click, so the focus has to move inside the click's task, and a
 * listener on the window, which would run last, is skipped by any ancestor that stops the click, as popovers and
 * dialogs do.
 */
export function focusTargetOnLabelPress(label: HTMLLabelElement): void {
	if (pressFocusedLabels.has(label)) {
		return;
	}
	pressFocusedLabels.add(label);
	label.addEventListener('click', (event) => {
		if (event.defaultPrevented || label.control || !label.htmlFor) {
			return;
		}
		const pressed = event.target instanceof Element ? event.target.closest(INTERACTIVE_CONTENT_SELECTOR) : null;
		if (pressed && pressed !== label && label.contains(pressed)) {
			return;
		}
		const root = label.getRootNode();
		const target =
			root instanceof Document || root instanceof ShadowRoot ? root.getElementById(label.htmlFor) : null;
		if (
			target instanceof HTMLElement &&
			target.tabIndex >= 0 &&
			!isAriaDisabled(target) &&
			!target.matches(GROUP_TARGET_SELECTOR)
		) {
			target.focus();
		}
	});
}

/** Points a visible label at a composed control and prefers it over `aria-label`. */
export function bindVisibleLabel(
	label: HTMLLabelElement,
	control: HTMLElement,
	options: { controlId: string; labelId: string; extraLabelIds?: readonly string[] },
): void {
	if (!label.id) {
		label.id = options.labelId;
	}
	if (!label.htmlFor) {
		label.htmlFor = options.controlId;
	}
	control.setAttribute('aria-labelledby', [label.id, ...(options.extraLabelIds ?? [])].join(' '));
	control.removeAttribute('aria-label');
	focusTargetOnLabelPress(label);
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
 * Binds a visible label or applies the control's `label` fallback.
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
