import type { JsxRenderable } from '@ecopages/jsx';
import { RuiFieldDescription, RuiFieldError, RuiStaticField } from '@ecopages/radiant-ui/field/view';
import { RuiLabel } from '@ecopages/radiant-ui/label';

/** What a caller can say about a control beside its label, hint and error. */
export type FieldAriaProps = {
	/** Ids of your own that describe the control, read after its error and hint. */
	'aria-describedby'?: string;
	/** Used while there is no `error`, which marks the control invalid by itself. */
	'aria-invalid'?: boolean | 'true' | 'false' | 'grammar' | 'spelling';
};

/** What a control needs so its label, hint and error are its own. */
export type FieldControlAria = FieldAriaProps & { id: string };

/**
 * The text a control starts with. There is none for a password, which is never written into the page.
 *
 * @remarks `defaultValue` is a property and not an attribute, so on a page with no script only `value` fills a control.
 */
export function initialValue(type: unknown, value: unknown, defaultValue: unknown): string | undefined {
	return type === 'password' ? undefined : ((value ?? defaultValue) as string | undefined);
}

export type FieldProps = FieldAriaProps & {
	/** `id` of the control. The hint and the error take theirs from it. */
	id: string;
	label: JsxRenderable;
	hint?: JsxRenderable;
	/** Why the server refused what was sent. */
	error?: JsxRenderable;
	class?: string;
	/** Draws the control with these attributes. */
	control: (aria: FieldControlAria) => JsxRenderable;
};

/** A labelled control with its hint and error tied to it, for a form that needs no script. */
export function Field({
	id,
	label,
	hint,
	error,
	control,
	'aria-describedby': describedBy,
	'aria-invalid': invalid,
	...props
}: FieldProps) {
	const describedByAll = [error ? `${id}-error` : null, hint ? `${id}-hint` : null, describedBy]
		.filter(Boolean)
		.join(' ');
	return (
		<RuiStaticField {...props}>
			<RuiLabel htmlFor={id}>{label}</RuiLabel>
			{control({
				id,
				'aria-invalid': error ? 'true' : invalid,
				'aria-describedby': describedByAll || undefined,
			})}
			{hint ? <RuiFieldDescription id={`${id}-hint`}>{hint}</RuiFieldDescription> : null}
			{error ? <RuiFieldError id={`${id}-error`} error={error} /> : null}
		</RuiStaticField>
	);
}
