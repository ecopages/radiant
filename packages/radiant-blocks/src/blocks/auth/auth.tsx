import type { JsxRenderable } from '@ecopages/jsx';
import type { JSX } from '@ecopages/jsx/jsx-runtime';
import { RuiAlertIcon, RuiAlertSurface } from '@ecopages/radiant-ui/alert/view';
import { RuiButton, type RuiButtonVariant } from '@ecopages/radiant-ui/button';
import { cx } from '@ecopages/radiant-ui/cx';
import { RuiInput, type RuiInputProps } from '@ecopages/radiant-ui/input';
import { RuiOneTimeCodeInput, type RuiOneTimeCodeCharacters } from '@ecopages/radiant-ui/one-time-code/view';
import { RuiSeparator } from '@ecopages/radiant-ui/separator';
import type { RbIntroPartProps, RbIntroProps, RbPartProps, RbRootProps } from '../../lib/block-props';
import { Field, initialValue, type FieldAriaProps } from '../../lib/field';
import { Intro } from '../../lib/intro';

/** A native form that posts to the caller's address. Its method is always `post`. */
export type RbAuthFormProps = JSX.IntrinsicElements['form'] & {
	/** Where the form is sent. */
	action: string;
};

/**
 * The native props of a form for one way in, and its address.
 *
 * @remarks `action` is named again because `Omit` drops the named props of a type that also has an index signature.
 */
type WayInFormProps = Omit<RbAuthFormProps, 'children'> & Pick<RbAuthFormProps, 'action'>;

export type RbAuthFieldProps = RuiInputProps &
	FieldAriaProps & {
		/** `id` of the input, one of a kind on the page. */
		id: string;
		name: string;
		label: JsxRenderable;
		hint?: JsxRenderable;
		/** Why the server refused what was sent. */
		error?: JsxRenderable;
	};

export type RbAuthSubmitProps = RbPartProps<HTMLButtonElement> & {
	variant?: RuiButtonVariant;
	name?: string;
	value?: string;
	disabled?: boolean;
};

type PasswordProps = WayInFormProps & {
	submitLabel: string;
	passwordLabel: string;
	/** Adds an email field. */
	emailLabel?: string;
	/** Adds a name field, for sign up. */
	nameLabel?: string;
	/** Adds a second new password field, `confirmPassword`. */
	confirmLabel?: string;
	/** The password is being chosen and not recalled: sign up and reset. */
	newPassword?: boolean;
	/** Said under the password, such as its rules. */
	passwordHint?: JsxRenderable;
	/** Shortest and longest new password. Not set on a password being recalled, which may predate the rule. */
	minLength?: number;
	maxLength?: number;
	/** The account a new password is for, so a password manager saves it there. It is not sent. */
	account?: string;
	/** What was typed, to fill in again. There is none for a password. */
	values?: { name?: string; email?: string };
	errors?: { name?: JsxRenderable; email?: JsxRenderable; password?: JsxRenderable; confirm?: JsxRenderable };
	/** Hidden inputs such as a CSRF token, further fields, or a link for a forgotten password. */
	children?: JsxRenderable;
};

type EmailLinkProps = WayInFormProps & {
	emailLabel: string;
	submitLabel: string;
	/** What was typed, to fill in again. */
	email?: string;
	error?: JsxRenderable;
	hint?: JsxRenderable;
	/** Look of the button. Give `outline` beside another way in. */
	variant?: RuiButtonVariant;
	/** Hidden inputs such as a CSRF token. */
	children?: JsxRenderable;
};

type CodeProps = WayInFormProps & {
	codeLabel: string;
	submitLabel: string;
	/** Number of characters in the code. Default: `6`. */
	length?: number;
	/** Which characters the code can have. Default: `digits`. */
	characters?: RuiOneTimeCodeCharacters;
	error?: JsxRenderable;
	hint?: JsxRenderable;
	/** Hidden inputs such as a CSRF token. */
	children?: JsxRenderable;
};

/** `id` of the form, one of a kind on the page. Its fields take theirs from it. */
type FormId = { id: string };

export type RbAuthPasswordProps = PasswordProps & FormId;
export type RbAuthEmailLinkProps = EmailLinkProps & FormId;
export type RbAuthCodeProps = CodeProps & FormId;

export type RbAuthProviderProps = {
	/** Text of the button, such as `Continue with GitHub`. */
	label: JsxRenderable;
	/** A mark before the text. Hide it from screen readers when the text names the provider. */
	icon?: JsxRenderable;
	class?: string;
} & (
	| (Omit<RbAuthFormProps, 'children' | 'class'> & {
			href?: never;
			/** Hidden inputs such as a CSRF token. */
			children?: JsxRenderable;
	  })
	| (Omit<RbPartProps<HTMLAnchorElement>, 'children' | 'class'> & { href: string; action?: never; children?: never })
);

export type RbAuthMessageTone = 'error' | 'success' | 'info';

/** A form of the preset takes its `id` from the block's when it has none of its own. */
type OptionalFormId = Partial<FormId>;

/** The preset: the whole screen from its props. */
export type RbAuthPresetProps = Omit<RbIntroProps, 'align'> & {
	/** Why the last attempt was refused. */
	error?: JsxRenderable;
	/** Good news, such as a link that was sent. */
	success?: JsxRenderable;
	password?: PasswordProps & OptionalFormId;
	code?: CodeProps & OptionalFormId;
	emailLink?: EmailLinkProps & OptionalFormId;
	providers?: RbAuthProviderProps[];
	/** Needs `@ecopages/radiant-blocks/passkey`; hidden without it. */
	passkey?: { label: JsxRenderable };
	/** Said between the password or code and the other ways in, such as `or`. */
	dividerLabel?: string;
	/** Links under the screen, such as the one to sign up. */
	footer?: JsxRenderable;
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbAuthComposedProps = {
	/** `RbAuthIntro`, `RbAuthMessage`, the ways in, `RbAuthDivider` and `RbAuthFooter`, or anything else. */
	children: JsxRenderable;
	title?: never;
	titleAs?: never;
	eyebrow?: never;
	description?: never;
	error?: never;
	success?: never;
	password?: never;
	code?: never;
	emailLink?: never;
	providers?: never;
	passkey?: never;
	dividerLabel?: never;
	footer?: never;
};

export type RbAuthProps = RbRootProps & (RbAuthPresetProps | RbAuthComposedProps);

/**
 * A screen to sign in, sign up or recover an account. Each way in is its own native form or link that goes to the
 * caller's address, so it needs no script and adding one leaves the others alone. Authentication, sessions, CSRF tokens
 * and rate limits are the caller's.
 *
 * @cssclass rb-auth - Root (`<section>`).
 * @cssclass rb-auth__inner - Column of the parts.
 * @cssclass rb-auth__intro - Title and the words around it (`RuiHeading`).
 * @cssclass rb-auth__message - An error or good news (`RuiAlertSurface`).
 * @cssclass rb-auth__form - A native form.
 * @cssclass rb-auth__field - A labelled control with its hint and error.
 * @cssclass rb-auth__submit - The button of a form.
 * @cssclass rb-auth__provider - A provider's form or link.
 * @cssclass rb-auth__passkey - The passkey button, hidden without its script.
 * @cssclass rb-auth__divider - Line between ways in.
 * @cssclass rb-auth__footer - Links under the screen.
 *
 * @cssprop --rb-auth-measure - Widest column. Default: `24rem`.
 */
export function RbAuth({ children, id, class: className, ...rest }: RbAuthProps) {
	const {
		title,
		titleAs,
		eyebrow,
		description,
		error,
		success,
		password,
		code,
		emailLink,
		providers,
		passkey,
		dividerLabel,
		footer,
		...props
	} = rest;
	return (
		<section {...props} id={id} class={cx('rb-auth', className)}>
			<div class="rb-auth__inner">
				{children ??
					presetParts((id as string | undefined) ?? 'rb-auth', {
						title: title!,
						titleAs,
						eyebrow,
						description,
						error,
						success,
						password,
						code,
						emailLink,
						providers,
						passkey,
						dividerLabel,
						footer,
					})}
			</div>
		</section>
	);
}

/** The parts the props form is made of, in order. `prefix` keeps the ids of its forms apart. */
function presetParts(
	prefix: string,
	{
		error,
		success,
		password,
		code,
		emailLink,
		providers,
		passkey,
		dividerLabel,
		footer,
		...intro
	}: RbAuthPresetProps,
) {
	const typed = Boolean(password || code);
	const others = Boolean(emailLink || providers?.length || passkey);
	return [
		<RbAuthIntro {...intro} />,
		<RbAuthMessage tone="error">{error}</RbAuthMessage>,
		<RbAuthMessage tone="success">{success}</RbAuthMessage>,
		password ? <RbAuthPassword id={`${prefix}-password`} {...password} /> : null,
		code ? <RbAuthCode id={`${prefix}-code`} {...code} /> : null,
		typed && others ? <RbAuthDivider label={dividerLabel} /> : null,
		emailLink ? (
			<RbAuthEmailLink id={`${prefix}-email-link`} variant={typed ? 'outline' : undefined} {...emailLink} />
		) : null,
		providers?.map((provider) => <RbAuthProvider {...provider} />),
		passkey ? <RbAuthPasskey label={passkey.label} /> : null,
		footer ? <RbAuthFooter>{footer}</RbAuthFooter> : null,
	];
}

/** The title of the screen, an `h1` unless told otherwise, with the words around it. */
export function RbAuthIntro({ titleAs = 'h1', class: className, ...props }: RbIntroPartProps) {
	return <Intro titleAs={titleAs} {...props} class={cx('rb-auth__intro', className)} />;
}

/**
 * Why an attempt was refused, or good news: an `alert` for an error and a `status` for other tones. Renders nothing
 * without content.
 *
 * @remarks Screen readers announce a message that is added to the page. One the page loads with may not be announced.
 */
export function RbAuthMessage({
	tone = 'error',
	class: className,
	children,
	...props
}: RbPartProps<HTMLDivElement> & { tone?: RbAuthMessageTone }) {
	if (!children) return null;
	return (
		<RuiAlertSurface
			{...props}
			variant={tone}
			role={tone === 'error' ? 'alert' : 'status'}
			class={cx('rb-auth__message', className)}
		>
			<RuiAlertIcon variant={tone} />
			<span>{children}</span>
		</RuiAlertSurface>
	);
}

/** A native form that is sent with `post`. The frame for a way in this block does not know. */
export function RbAuthForm({ class: className, ...props }: RbAuthFormProps) {
	return <form {...props} method="post" class={cx('rb-auth__form', className as string)} />;
}

/** A labelled input. A password is never written into the page, whatever `value` and `defaultValue` say. */
export function RbAuthField({
	id,
	label,
	hint,
	error,
	type = 'text',
	value,
	defaultValue,
	class: className,
	'aria-describedby': describedBy,
	'aria-invalid': invalid,
	...props
}: RbAuthFieldProps) {
	return (
		<Field
			id={id as string}
			label={label as JsxRenderable}
			hint={hint as JsxRenderable}
			error={error as JsxRenderable}
			class="rb-auth__field"
			aria-describedby={describedBy}
			aria-invalid={invalid}
			control={(aria) => (
				<RuiInput
					{...props}
					{...aria}
					type={type as string}
					value={initialValue(type, value, defaultValue)}
					class={className as string | undefined}
				/>
			)}
		/>
	);
}

/** The button that sends a form. */
export function RbAuthSubmit({ class: className, ...props }: RbAuthSubmitProps) {
	return <RuiButton {...props} type="submit" class={cx('rb-auth__submit', className)} />;
}

/** Email and password, for sign in, sign up and reset. */
export function RbAuthPassword({
	id,
	submitLabel,
	passwordLabel,
	emailLabel,
	nameLabel,
	confirmLabel,
	newPassword = false,
	passwordHint,
	minLength,
	maxLength,
	account,
	values,
	errors,
	children,
	...props
}: RbAuthPasswordProps) {
	const autocomplete = newPassword ? 'new-password' : 'current-password';
	const length = newPassword ? { minlength: minLength, maxlength: maxLength } : {};
	return (
		<RbAuthForm {...(props as RbAuthFormProps)} id={id as string}>
			{nameLabel ? (
				<RbAuthField
					id={`${id}-name`}
					name="name"
					label={nameLabel}
					autocomplete="name"
					value={values?.name}
					error={errors?.name}
					required
				/>
			) : null}
			{emailLabel ? (
				<RbAuthField
					id={`${id}-email`}
					name="email"
					type="email"
					label={emailLabel}
					autocomplete="username"
					value={values?.email}
					error={errors?.email}
					required
				/>
			) : null}
			{account ? (
				<RuiInput
					type="email"
					autocomplete="username"
					value={account as string}
					readonly
					hidden
					tabindex={-1}
				/>
			) : null}
			<RbAuthField
				{...length}
				id={`${id}-password`}
				name="password"
				type="password"
				label={passwordLabel}
				autocomplete={autocomplete}
				hint={passwordHint}
				error={errors?.password}
				required
			/>
			{confirmLabel ? (
				<RbAuthField
					{...length}
					id={`${id}-confirm`}
					name="confirmPassword"
					type="password"
					label={confirmLabel}
					autocomplete="new-password"
					error={errors?.confirm}
					required
				/>
			) : null}
			{children as JsxRenderable}
			<RbAuthSubmit>{submitLabel}</RbAuthSubmit>
		</RbAuthForm>
	);
}

/** An email address to send a link or a code to, also for a forgotten password. */
export function RbAuthEmailLink({
	id,
	emailLabel,
	submitLabel,
	email,
	error,
	hint,
	variant,
	children,
	...props
}: RbAuthEmailLinkProps) {
	return (
		<RbAuthForm {...(props as RbAuthFormProps)} id={id as string}>
			<RbAuthField
				id={`${id}-email`}
				name="email"
				type="email"
				label={emailLabel}
				autocomplete="email"
				value={email}
				error={error}
				hint={hint}
				required
			/>
			{children as JsxRenderable}
			<RbAuthSubmit variant={variant}>{submitLabel}</RbAuthSubmit>
		</RbAuthForm>
	);
}

/** The code from a message or an authenticator app, sent as `code`. */
export function RbAuthCode({
	id,
	codeLabel,
	submitLabel,
	length = 6,
	characters,
	error,
	hint,
	children,
	...props
}: RbAuthCodeProps) {
	return (
		<RbAuthForm {...(props as RbAuthFormProps)} id={id as string}>
			<Field
				id={`${id}-code`}
				label={codeLabel}
				hint={hint}
				error={error}
				class="rb-auth__field"
				control={(aria) => (
					<RuiOneTimeCodeInput {...aria} name="code" length={length} characters={characters} required />
				)}
			/>
			{children as JsxRenderable}
			<RbAuthSubmit>{submitLabel}</RbAuthSubmit>
		</RbAuthForm>
	);
}

/** A social or single sign-on provider: a form that posts to `action`, or a link to `href`. */
export function RbAuthProvider({ label, icon, class: className, ...props }: RbAuthProviderProps) {
	if (props.href !== undefined) {
		const { action: _, children: __, ...link } = props;
		return (
			<RuiButton {...link} variant="outline" class={cx('rb-auth__provider', className)}>
				{icon}
				{label}
			</RuiButton>
		);
	}
	const { children, href: _, ...form } = props;
	return (
		<RbAuthForm {...(form as RbAuthFormProps)} class={cx('rb-auth__provider', className)}>
			{children as JsxRenderable}
			<RbAuthSubmit variant="outline">
				{icon}
				{label}
			</RbAuthSubmit>
		</RbAuthForm>
	);
}

/**
 * A button for a passkey, hidden until `@ecopages/radiant-blocks/passkey` finds that the browser has them. A press
 * dispatches `rb-auth-passkey`.
 */
export function RbAuthPasskey({
	label,
	class: className,
	...props
}: Omit<RbPartProps<HTMLButtonElement>, 'children'> & { label: JsxRenderable }) {
	return (
		<RuiButton
			{...props}
			type="button"
			variant="outline"
			class={cx('rb-auth__passkey', className)}
			hidden
			data-rb-passkey
		>
			{label}
		</RuiButton>
	);
}

/** A line between ways in, with a word in it when `label` is given. */
export function RbAuthDivider({
	label,
	class: className,
	...props
}: Omit<RbPartProps<HTMLDivElement>, 'children'> & { label?: string }) {
	return (
		<div {...props} class={cx('rb-auth__divider', className)}>
			<RuiSeparator aria-hidden="true" />
			{label ? [<span>{label}</span>, <RuiSeparator aria-hidden="true" />] : null}
		</div>
	);
}

/** Links under the screen. */
export function RbAuthFooter({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-auth__footer', className)} />;
}
