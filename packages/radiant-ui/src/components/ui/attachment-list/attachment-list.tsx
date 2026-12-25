import type { JsxCustomElementAttributes, JsxElementProps, JsxRenderable } from '@ecopages/jsx';
import { cx } from '@/lib/cx';
import { RuiIconPlus } from '@/lib/icons';
import { RuiAttachmentList as RuiAttachmentListElement, type RuiAttachmentListProps } from './attachment-list.script';

/**
 * The files of a form's file input, with their uploads. Place it in the form, such as in `RuiComposerAttachments`.
 *
 * @remarks The list is a plain `<ul>`: `RuiAttachmentGroup` has a place for children, which a view around this one empties when
 * it hydrates.
 *
 * @cssclass rui-attachment-list - Host.
 * @cssclass rui-attachment-list__message - Refused files.
 */
export function RuiAttachmentList({
	upload,
	uploadTexts,
	class: className,
	...props
}: Omit<JsxCustomElementAttributes<RuiAttachmentListElement, RuiAttachmentListProps>, 'children'>) {
	return (
		<RuiAttachmentListElement
			{...props}
			prop:upload={upload}
			prop:uploadTexts={uploadTexts}
			class={cx('rui-attachment-list', className)}
		>
			<ul class="rui-attachment-group" data-ref="list" role="list" />
			<p class="rui-attachment-list__message" data-ref="message" role="status" />
		</RuiAttachmentListElement>
	);
}

export type RuiAttachmentInputProps = Omit<JsxElementProps<HTMLInputElement>, 'children' | 'type' | 'hidden'> & {
	/** Accessible name, such as `Add files`. */
	label: string;
	/** Name the files are submitted under. */
	name: string;
	/** Takes several files. */
	multiple?: boolean;
	/** Accepted types, such as `image/*,.pdf`. */
	accept?: string;
	disabled?: boolean;
	/** Replaces the icon. */
	children?: JsxRenderable;
};

/**
 * Button that adds files: a native file input, so it works without the script.
 *
 * @remarks The input is hidden visually only, so it takes focus, and a browser can say on it why the form is not sent.
 *
 * @cssclass rui-attachment-input - Button.
 * @cssclass rui-attachment-input__control - Native file input.
 */
export function RuiAttachmentInput({ label, children, class: className, ...props }: RuiAttachmentInputProps) {
	return (
		<label
			class={cx('rui-button rui-button--ghost rui-button--sm rui-button--square rui-attachment-input', className)}
		>
			{children ?? <RuiIconPlus />}
			<input {...props} type="file" class="rui-attachment-input__control" aria-label={label} title={label} />
		</label>
	);
}
