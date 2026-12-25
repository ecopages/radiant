import type { JsxElementProps, JsxRenderable } from '@ecopages/jsx';
import { isServer } from '@ecopages/radiant/is-server';
import { cx } from '@/lib/cx';
import { RuiIconStop, RuiIconX } from '@/lib/icons';
import { Intrinsic } from '@/lib/intrinsic';
import { RuiButton, type RuiButtonControlProps } from '../button/button';
import { RuiProgress } from '../progress/progress';
import { RuiAttachmentOutcome } from './attachment.script';

/** Where the upload of a file is. */
export type RuiAttachmentState = 'waiting' | 'uploading' | 'stopped' | 'error' | 'done';

type AttachmentRootProps = Omit<JsxElementProps<HTMLElement>, 'children'> & {
	/** File name. */
	name: string;
	/** Root element. Default: `div`. Use `li` in a `RuiAttachmentGroup`. */
	as?: 'div' | 'li';
	/** Where its upload is. Leave it out for a file that is already there, such as one in a message. */
	state?: RuiAttachmentState;
	/** Percentage uploaded. Leave it out while the amount is unknown. */
	progress?: number | null;
	/**
	 * Says the state in words. Give the reason after an error.
	 *
	 * @remarks Default: `Waiting`, `Uploading`, `Stopped`, `Not uploaded` or `Uploaded`.
	 */
	stateText?: string;
};

/** The short way: the whole attachment from its props. */
export type RuiAttachmentPresetProps = {
	/** Icon or small picture. */
	media?: JsxRenderable;
	/** A second line, such as the size. */
	description?: JsxRenderable;
	/** Makes the name a link that covers the attachment. */
	href?: string;
	/** Buttons, such as one that removes it. */
	actions?: JsxRenderable;
	children?: never;
};

/** The composed form: the parts, written out. */
export type RuiAttachmentComposedProps = { [Key in Exclude<keyof RuiAttachmentPresetProps, 'children'>]?: never } & {
	/** `RuiAttachmentContent` and the other parts. */
	children: JsxRenderable;
};

export type RuiAttachmentProps = AttachmentRootProps & (RuiAttachmentPresetProps | RuiAttachmentComposedProps);

const STATE_TEXT: Record<RuiAttachmentState, string> = {
	waiting: 'Waiting',
	uploading: 'Uploading',
	stopped: 'Stopped',
	error: 'Not uploaded',
	done: 'Uploaded',
};

/**
 * A file that belongs to a message, to one being written, or to a form. Pass `description` and the other props for the whole
 * attachment, or write its parts as children.
 *
 * @remarks
 * Both ways end with the line for `state`, so a composed one cannot leave a failure to color alone. A screen reader
 * hears the name with the text when the upload fails or is done, and nothing for each step of `progress`. An attachment
 * that is new and brings its outcome along is read out too, but not one in the page the server sent.
 *
 * @cssclass rui-attachment - Row; `data-state` is the state.
 * @cssclass rui-attachment__state - Line that says the state.
 * @cssclass rui-attachment__state-text - Its words.
 *
 * @cssprop --rui-attachment-surface - Background. Default: `--background`.
 * @cssprop --rui-attachment-radius - Corner radius. Default: `--radius-control`.
 */
export function RuiAttachment(props: RuiAttachmentProps) {
	return <AttachmentCard {...props} announces />;
}

/** @remarks `rui-file-upload` and `rui-attachment-list` read the outcomes out themselves, so theirs do not announce. */
export function AttachmentCard({
	announces,
	as = 'div',
	name,
	state,
	progress,
	stateText,
	media,
	description,
	href,
	actions,
	children,
	class: className,
	...props
}: RuiAttachmentProps & { announces?: boolean }) {
	return (
		<Intrinsic as={as} {...props} class={cx('rui-attachment', className)} data-state={state}>
			{children !== undefined
				? children
				: [
						media ? <RuiAttachmentMedia>{media}</RuiAttachmentMedia> : null,
						<RuiAttachmentContent>
							<RuiAttachmentTitle>
								{href ? <RuiAttachmentTrigger href={href}>{name}</RuiAttachmentTrigger> : name}
							</RuiAttachmentTitle>
							{description ? <RuiAttachmentDescription>{description}</RuiAttachmentDescription> : null}
						</RuiAttachmentContent>,
						actions ? <RuiAttachmentActions>{actions}</RuiAttachmentActions> : null,
					]}
			{state ? (
				<State
					announces={announces}
					name={name}
					state={state}
					progress={progress}
					text={stateText ?? STATE_TEXT[state]}
				/>
			) : null}
		</Intrinsic>
	);
}

type StateProps = {
	announces?: boolean;
	name: string;
	state: RuiAttachmentState;
	progress?: number | null;
	text: string;
};

function State({ announces, name, state, progress, text }: StateProps) {
	const isOutcome = state === 'error' || state === 'done';
	return (
		<div class="rui-attachment__state">
			{state === 'uploading' ? (
				<RuiProgress size="sm" value={progress} label={`${name}: ${text}`} />
			) : (
				<span class={cx('rui-attachment__state-text', state === 'done' && 'sr-only')}>{text}</span>
			)}
			{announces ? (
				<RuiAttachmentOutcome
					hidden
					data-server={isServer ? '' : undefined}
					text={isOutcome ? `${name}: ${text}` : ''}
				/>
			) : null}
		</div>
	);
}

/**
 * Icon or small picture.
 *
 * @cssclass rui-attachment__media - Icon or small picture.
 */
export function RuiAttachmentMedia({ children, class: className, ...props }: JsxElementProps<HTMLDivElement>) {
	return (
		<div {...props} class={cx('rui-attachment__media', className)}>
			{children}
		</div>
	);
}

/**
 * Column of the title and the description.
 *
 * @cssclass rui-attachment__content - Column.
 */
export function RuiAttachmentContent({ children, class: className, ...props }: JsxElementProps<HTMLDivElement>) {
	return (
		<div {...props} class={cx('rui-attachment__content', className)}>
			{children}
		</div>
	);
}

/**
 * File name. A long one wraps, so its end stays readable. Place `RuiAttachmentTrigger` in it to open the file. In a
 * message, a `RuiConversation` reads it out.
 *
 * @cssclass rui-attachment__title - File name.
 */
export function RuiAttachmentTitle({ children, class: className, ...props }: JsxElementProps<HTMLSpanElement>) {
	return (
		<span {...props} class={cx('rui-attachment__title', className)} data-message-text="">
			{children}
		</span>
	);
}

/**
 * Second line, such as the size.
 *
 * @cssclass rui-attachment__description - Second line.
 */
export function RuiAttachmentDescription({ children, class: className, ...props }: JsxElementProps<HTMLSpanElement>) {
	return (
		<span {...props} class={cx('rui-attachment__description', className)}>
			{children}
		</span>
	);
}

/**
 * Buttons, such as one that removes the file. They stay on top of `RuiAttachmentTrigger`.
 *
 * @cssclass rui-attachment__actions - Buttons.
 */
export function RuiAttachmentActions({ children, class: className, ...props }: JsxElementProps<HTMLDivElement>) {
	return (
		<div {...props} class={cx('rui-attachment__actions', className)}>
			{children}
		</div>
	);
}

export type RuiAttachmentButtonProps = Omit<
	RuiButtonControlProps,
	'type' | 'aria-label' | 'pressed' | 'defaultPressed' | 'toggle'
> & {
	/** Accessible name, with the file in it, such as `Remove schedule.pdf`. */
	label: string;
	/** Replaces the icon, or the words `Try again` of `RuiAttachmentRetry`. */
	children?: JsxRenderable;
};

/**
 * Button that stops the upload, for `RuiAttachmentActions` beside `RuiAttachmentRemove`.
 *
 * @remarks
 * It does nothing by itself: stop the upload in `on:click`. Draw it while the file is `uploading`. The file stays, so follow it
 * with `RuiAttachmentRetry`, and move focus there.
 */
export function RuiAttachmentStop({ label, children, ...props }: RuiAttachmentButtonProps) {
	return (
		<RuiButton variant="ghost" size="sm" square {...props} aria-label={label}>
			{children ?? <RuiIconStop />}
		</RuiButton>
	);
}

/**
 * Button that starts a stopped or failed upload again, for `RuiAttachmentActions` beside `RuiAttachmentRemove`.
 *
 * @remarks
 * It does nothing by itself: start the upload in `on:click`. Begin `label` with the words on the button, so that somebody
 * who speaks them to their device presses it.
 */
export function RuiAttachmentRetry({ label, children, ...props }: RuiAttachmentButtonProps) {
	return (
		<RuiButton variant="ghost" size="sm" {...props} aria-label={label}>
			{children ?? 'Try again'}
		</RuiButton>
	);
}

/**
 * Button that takes the file out, for `RuiAttachmentActions`.
 *
 * @remarks It does nothing by itself: take the file out in `on:click`.
 */
export function RuiAttachmentRemove({ label, children, ...props }: RuiAttachmentButtonProps) {
	return (
		<RuiButton variant="ghost" size="sm" square {...props} aria-label={label}>
			{children ?? <RuiIconX />}
		</RuiButton>
	);
}

export type RuiAttachmentTriggerProps =
	| (JsxElementProps<HTMLAnchorElement> & {
			/** Address of the file. */
			href: string;
	  })
	| (JsxElementProps<HTMLButtonElement> & {
			href?: undefined;
			/** It is a button of the attachment, and sends no form. */
			type?: never;
	  });

/**
 * Link, or button without `href`, that covers the attachment. Its children name it, so place it around the file name.
 *
 * @remarks
 * Do not open a file the user chose at an object URL: a document there, such as an SVG or HTML file, runs its scripts
 * with the rights of your page.
 *
 * @cssclass rui-attachment__trigger - Link or button; its area is the whole attachment.
 */
export function RuiAttachmentTrigger(props: RuiAttachmentTriggerProps) {
	if (props.href !== undefined) {
		const { children, class: className, ...link } = props;
		return (
			<a {...link} class={cx('rui-attachment__trigger', className)} data-message-text="">
				{children}
			</a>
		);
	}
	const { children, class: className, href: _, ...button } = props;
	return (
		<button {...button} type="button" class={cx('rui-attachment__trigger', className)} data-message-text="">
			{children}
		</button>
	);
}

/**
 * List of attachments, each with `as="li"`. It wraps onto more lines.
 *
 * @cssclass rui-attachment-group - List.
 */
export function RuiAttachmentGroup({ children, class: className, ...props }: JsxElementProps<HTMLUListElement>) {
	return (
		<ul {...props} class={cx('rui-attachment-group', className)} role="list">
			{children}
		</ul>
	);
}
