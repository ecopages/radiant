import type { JsxRenderable } from '@ecopages/jsx';
import type { JSX } from '@ecopages/jsx/jsx-runtime';
import { RuiAlertIcon, RuiAlertSurface } from '@ecopages/radiant-ui/alert/view';
import { RuiButton } from '@ecopages/radiant-ui/button';
import { cx } from '@ecopages/radiant-ui/cx';
import { RuiInput, type RuiInputProps } from '@ecopages/radiant-ui/input';
import { RuiTextarea, type RuiTextareaProps } from '@ecopages/radiant-ui/textarea';
import type { RbAlign, RbIntroPartProps, RbIntroProps, RbPartProps, RbRootProps } from '../../lib/block-props';
import { Field, initialValue, type FieldAriaProps } from '../../lib/field';
import { Intro } from '../../lib/intro';

/** A native form that posts to the caller's address. Its method is always `post`. */
export type RbContactFormProps = JSX.IntrinsicElements['form'] & {
	/** Where the form is sent. */
	action: string;
};

export type RbContactFieldProps = RuiInputProps &
	FieldAriaProps & {
		/** `id` of the control, one of a kind on the page. */
		id: string;
		name: string;
		label: JsxRenderable;
		hint?: JsxRenderable;
		/** Why the server refused what was sent. */
		error?: JsxRenderable;
		/** A text area in place of a one-line input. */
		multiline?: boolean;
		/** Lines a text area shows. */
		rows?: number;
	};

export type RbContactStatusTone = 'success' | 'error' | 'info';

/** The preset: the whole block from its props. */
export type RbContactPresetProps = Partial<RbIntroProps> & {
	/** Address the form posts to. */
	action: string;
	/** Label of the name field, posted as `name`. */
	nameLabel: JsxRenderable;
	/** Label of the email address field, posted as `email`. */
	emailLabel: JsxRenderable;
	/** Label of the message field, posted as `message`. */
	messageLabel: JsxRenderable;
	/** Text of the button that sends the form. */
	submitLabel: JsxRenderable;
	/** What was typed, to fill in again after a refusal. */
	values?: { name?: string; email?: string; message?: string };
	/** Why the server refused each field. */
	errors?: { name?: JsxRenderable; email?: JsxRenderable; message?: JsxRenderable };
	/** Drawn after the message: more fields, hidden inputs, a trap for bots or a check of your own. */
	fields?: JsxRenderable;
	/** Good news, such as "Your message was sent". */
	status?: JsxRenderable;
	/** Why the message was not sent. */
	error?: JsxRenderable;
	/** A line under the button, such as when to expect an answer. */
	note?: JsxRenderable;
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbContactComposedProps = {
	/** `RbContactIntro`, `RbContactStatus` and `RbContactForm`, or anything else between them. */
	children: JsxRenderable;
	/** Side the parts line up on, those of `RbContactIntro` included. Default: `start`. */
	align?: RbAlign;
	action?: never;
	nameLabel?: never;
	emailLabel?: never;
	messageLabel?: never;
	submitLabel?: never;
	values?: never;
	errors?: never;
	fields?: never;
	status?: never;
	error?: never;
	note?: never;
	title?: never;
	titleAs?: never;
	eyebrow?: never;
	description?: never;
};

export type RbContactProps = RbRootProps & (RbContactPresetProps | RbContactComposedProps);

/**
 * A form to write to the owner of a page. It posts as a native form, so it needs no script. Checking what arrives,
 * stopping abuse and sending it on are the caller's.
 *
 * @remarks
 * The controls of the props form take their `id` from the block's: `<id>-name`, `<id>-email` and `<id>-message`,
 * with `contact` when the block has no `id`. Give each block its own `id` when a page has two.
 *
 * @cssclass rb-contact - Root (`<section>`).
 * @cssclass rb-contact--center - Centered heading, labels and button.
 * @cssclass rb-contact__inner - Heading and form.
 * @cssclass rb-contact__status - Good news or why nothing was sent (`RuiAlertSurface`).
 * @cssclass rb-contact__form - The form.
 * @cssclass rb-contact__field - A labelled control with its hint and error.
 * @cssclass rb-contact__actions - Row of buttons.
 * @cssclass rb-contact__note - Line under the button.
 *
 * @cssprop --rb-contact-measure - Widest form. Default: `36rem`.
 */
export function RbContact({ children, align = 'start', id, class: className, ...rest }: RbContactProps) {
	const {
		action,
		nameLabel,
		emailLabel,
		messageLabel,
		submitLabel,
		values,
		errors,
		fields,
		status,
		error,
		note,
		title,
		titleAs,
		eyebrow,
		description,
		...props
	} = rest;
	return (
		<section {...props} id={id} class={cx('rb-contact', align === 'center' && 'rb-contact--center', className)}>
			<div class="rb-contact__inner">
				{children ??
					presetParts((id as string | undefined) ?? 'contact', {
						action: action!,
						nameLabel,
						emailLabel,
						messageLabel,
						submitLabel,
						values,
						errors,
						fields,
						status,
						error,
						note,
						title,
						titleAs,
						eyebrow,
						description,
						align,
					})}
			</div>
		</section>
	);
}

/** The parts the props form is made of, in order. `prefix` keeps the ids of its controls apart. */
function presetParts(
	prefix: string,
	{
		action,
		nameLabel,
		emailLabel,
		messageLabel,
		submitLabel,
		values,
		errors,
		fields,
		status,
		error,
		note,
		...intro
	}: RbContactPresetProps,
) {
	return [
		<RbContactIntro {...intro} />,
		<RbContactStatus tone="error">{error}</RbContactStatus>,
		<RbContactStatus>{status}</RbContactStatus>,
		<RbContactForm action={action}>
			<RbContactField
				id={`${prefix}-name`}
				name="name"
				label={nameLabel}
				autocomplete="name"
				value={values?.name}
				error={errors?.name}
				required
			/>
			<RbContactField
				id={`${prefix}-email`}
				name="email"
				type="email"
				label={emailLabel}
				autocomplete="email"
				value={values?.email}
				error={errors?.email}
				required
			/>
			<RbContactField
				id={`${prefix}-message`}
				name="message"
				label={messageLabel}
				multiline
				rows={6}
				value={values?.message}
				error={errors?.message}
				required
			/>
			{fields}
			<RbContactActions>
				<RuiButton type="submit">{submitLabel}</RuiButton>
			</RbContactActions>
			{note ? <RbContactNote>{note}</RbContactNote> : null}
		</RbContactForm>,
	];
}

/** The heading over the form, or nothing when it has no part of one. */
export function RbContactIntro(props: RbIntroPartProps) {
	return <Intro {...props} />;
}

/**
 * Good news, or with `tone="error"` why nothing was sent: an `alert` for an error and a `status` for other tones.
 * Renders nothing without content.
 *
 * @remarks Screen readers announce a message that is added to the page. One the page loads with may not be announced.
 */
export function RbContactStatus({
	tone = 'success',
	class: className,
	children,
	...props
}: RbPartProps<HTMLDivElement> & { tone?: RbContactStatusTone }) {
	if (!children) return null;
	return (
		<RuiAlertSurface
			{...props}
			variant={tone}
			role={tone === 'error' ? 'alert' : 'status'}
			class={cx('rb-contact__status', className)}
		>
			<RuiAlertIcon variant={tone} />
			<span>{children}</span>
		</RuiAlertSurface>
	);
}

/** The form, sent with `post`. Holds `RbContactField` and `RbContactActions` parts, and any control of your own. */
export function RbContactForm({ class: className, ...props }: RbContactFormProps) {
	return <form {...props} method="post" class={cx('rb-contact__form', className as string)} />;
}

/** A labelled input or text area, with its hint and error. A password is never written into the page. */
export function RbContactField({
	id,
	label,
	hint,
	error,
	multiline,
	type = 'text',
	value,
	defaultValue,
	class: className,
	'aria-describedby': describedBy,
	'aria-invalid': invalid,
	...props
}: RbContactFieldProps) {
	const shown = initialValue(type, value, defaultValue);
	return (
		<Field
			id={id as string}
			label={label as JsxRenderable}
			hint={hint as JsxRenderable}
			error={error as JsxRenderable}
			class="rb-contact__field"
			aria-describedby={describedBy}
			aria-invalid={invalid}
			control={(aria) =>
				multiline ? (
					<RuiTextarea
						{...(props as RuiTextareaProps)}
						{...aria}
						value={shown}
						class={className as string | undefined}
					/>
				) : (
					<RuiInput
						{...props}
						{...aria}
						type={type as string}
						value={shown}
						class={className as string | undefined}
					/>
				)
			}
		/>
	);
}

/** The row of the button that sends the form. */
export function RbContactActions({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-contact__actions', className)} />;
}

/** A line under the button. */
export function RbContactNote({ class: className, ...props }: RbPartProps<HTMLParagraphElement>) {
	return <p {...props} class={cx('rb-contact__note', className)} />;
}
