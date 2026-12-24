import type { ContextProvider } from '@ecopages/radiant/context';
import {
	describesRequired,
	findControlledFieldErrors,
	findFieldControl,
	findFieldDescription,
	findFieldError,
	findFieldErrorElements,
	findFieldLabel,
	findFieldWarningElements,
	getAriaControlTargets,
	getDeclaredAriaTargets,
	getHeldNativeControls,
	isNativeTextControl,
	paintsOwnFieldAria,
	RUI_FIELD_MANAGED_ATTR,
	supportsAriaFieldState,
} from '@/lib/form/control-protocol';
import { needsUniqueId, uniqueId, uniqueIdPattern } from '@/lib/unique-id';
import { replaceDescribedByIds } from '../shared/described-by';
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
import type { fieldContext, FieldContextValue } from './field-context';

const ID_PREFIX = 'rui-field';

/**
 * The description, error and controlled error ids a field writes: its {@link uniqueId}, then the part. A server render
 * wrote ids the field in the browser never published, so their shape is what tells them from authored ones.
 */
const FIELD_ID = uniqueIdPattern(ID_PREFIX, '-(?:desc|error|controlled-error-\\d+)');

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

/** What a field says of its control, from the form and from its own props. */
export type FieldPresentation = {
	error: string | undefined;
	warning: string | undefined;
	invalid: boolean;
	required: boolean;
	requiredText: string;
};

/**
 * Paints a field: the ARIA of its control, its label, and its description, error and warning regions. It changes no
 * registration.
 */
export class FieldPresenter {
	readonly uid = uniqueId(ID_PREFIX);
	/** The field's own ids in the last `describedBy`, which for a painted target also lists its authored ones. */
	private fieldDescribedBy: readonly string[] = [];
	private requiredText = '';
	private targetObserver?: MutationObserver;
	private awaitedHost: HTMLElement | null = null;
	/** The id of the visible label this field bound to each target with `aria-labelledby`. */
	private readonly boundLabels = new WeakMap<HTMLElement, string>();
	/** The `id` this field assigned to each target, as opposed to an authored one. */
	private readonly assignedIds = new WeakMap<HTMLElement, string>();

	constructor(
		private readonly field: HTMLElement,
		private readonly getProvider: () => ContextProvider<typeof fieldContext>,
	) {}

	/** Stops waiting for a target to render, as the field leaves the document. */
	disconnect(): void {
		this.watchForTarget(null);
	}

	/**
	 * Watches a painting host until its target renders. The field publishes no `describedBy` before that, so the
	 * first render of the target keeps the `aria-describedby` its author wrote, for {@link listDescribedBy}.
	 */
	private watchForTarget(host: HTMLElement | null): void {
		const awaited = this.field.isConnected ? host : null;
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
		const heldId = getRequiredDescriptionId(this.field);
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
		const requiredId = holdRequiredDescription(this.field, saysRequired, this.requiredText) ?? groupsOwn;
		this.fieldDescribedBy = requiredId ? [...fieldIds, requiredId] : fieldIds;
		return awaitsTarget ? '' : [...authored, ...this.fieldDescribedBy].join(' ');
	}

	/** Publishes the `describedBy` of a painting host once its target has rendered, and changes nothing else. */
	private describeRenderedTarget(): void {
		if (!this.awaitedHost || getDeclaredAriaTargets(this.awaitedHost).length === 0) {
			return;
		}
		const context = this.getProvider().getContext();
		const describedBy = this.listDescribedBy(this.awaitedHost, [...this.fieldDescribedBy], context.required);
		this.publishFieldContext({ ...context, describedBy });
	}

	/** Paints `state` on `controlHost`, the label and the text regions, and publishes it on {@link fieldContext}. */
	paint(controlHost: HTMLElement | null, state: FieldPresentation): void {
		this.requiredText = state.requiredText;
		const ariaTargets = controlHost ? getAriaControlTargets(controlHost) : [];
		const ariaTarget = ariaTargets[0] ?? null;
		const paintedByHost = controlHost != null && paintsOwnFieldAria(controlHost);
		const controlId =
			!paintedByHost && ariaTarget && !needsUniqueId(ariaTarget) ? ariaTarget.id : `${this.uid}-control`;
		const { error: errorMessage, invalid, required } = state;

		const { describedBy, descriptionId, errorId } = this.syncDescriptions(errorMessage);
		if (paintedByHost) {
			this.releaseHost(controlHost);
		} else {
			this.syncAriaTargets(ariaTargets, controlId, describedBy, invalid, required);
		}
		if (controlHost && ariaTarget && describesRequired(controlHost)) {
			setRequiredByField(controlHost, required, this.requiredText);
			syncRequiredDescription(controlHost, ariaTarget);
		}
		const labelId = this.syncLabel(ariaTargets, ariaTarget, paintedByHost, controlId);
		const listed = this.listDescribedBy(paintedByHost ? controlHost : null, describedBy, required);

		this.syncErrorPresentation(errorMessage);
		this.syncWarningPresentation(state.warning);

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

	private syncDescriptions(errorMessage: string | undefined) {
		const describedBy: string[] = [];
		const description = findFieldDescription(this.field);
		const descriptionId = claimId(description, `${this.uid}-desc`);
		if (description) {
			describedBy.push(descriptionId);
		}
		const error = findFieldError(this.field);
		const errorId = claimId(error, `${this.uid}-error`);
		if (error && errorMessage) describedBy.push(errorId);
		for (const [index, controlled] of findControlledFieldErrors(this.field).entries()) {
			if (needsUniqueId(controlled)) controlled.id = `${this.uid}-controlled-error-${index}`;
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
		const label = findFieldLabel(this.field);
		if (!label) {
			this.releaseBoundLabels(targets);
			return '';
		}
		if (paintedByHost) {
			if (needsUniqueId(label)) label.id = `${this.uid}-label`;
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

		for (const target of targets) {
			bindVisibleLabel(label, target, { labelId: `${this.uid}-label` });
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
		const control = findFieldControl(this.field);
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
			if (needsUniqueId(target)) {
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
		const published = this.getProvider().getContext().describedBy.split(' ');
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
		for (const region of findFieldWarningElements(this.field)) {
			setTextIfChanged(region, warning ?? '');
			region.hidden = !warning;
			if (warning) region.removeAttribute('hidden');
		}
	}

	private syncErrorPresentation(errorMessage: string | undefined): void {
		for (const error of findFieldErrorElements(this.field)) {
			setTextIfChanged(error, errorMessage ?? '');
			error.hidden = !errorMessage;
			if (errorMessage) error.removeAttribute('hidden');
		}
	}

	private publishFieldContext(next: FieldContextValue): void {
		const previous = this.getProvider().getContext();
		if (isSameFieldContext(previous, next)) return;
		this.getProvider().setContext(next);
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
