import type { JsxRenderable } from '@ecopages/jsx';
import { RuiFieldDescription, RuiFieldError, RuiStaticField } from '@ecopages/radiant-ui/field/view';
import { RuiLabel } from '@ecopages/radiant-ui/label';

/** What a control needs so its label, hint and error are its own. */
export type FieldControlAria = { id: string; 'aria-invalid'?: 'true'; 'aria-describedby'?: string };

export type FieldProps = {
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
export function Field({ id, label, hint, error, control, ...props }: FieldProps) {
	const describedBy = [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(' ');
	return (
		<RuiStaticField {...props}>
			<RuiLabel htmlFor={id}>{label}</RuiLabel>
			{control({
				id,
				'aria-invalid': error ? 'true' : undefined,
				'aria-describedby': describedBy || undefined,
			})}
			{hint ? <RuiFieldDescription id={`${id}-hint`}>{hint}</RuiFieldDescription> : null}
			{error ? <RuiFieldError id={`${id}-error`} error={error} /> : null}
		</RuiStaticField>
	);
}
