import type { JSX_PROPS } from '@ecopages/jsx';
import { customElement, prop } from '@ecopages/radiant';
import { AttachmentsHostElement, type AttachmentsHostProps } from '../shared/attachments-host';

export type RuiAttachmentListProps = AttachmentsHostProps & {
	/** Name of its file input, for a form with more than one. */
	name?: string;
};

/**
 * `<rui-attachment-list>` — the files of a form's file input, such as the ones to send with a message.
 *
 * The custom element is a behavior host: it does not render the file input. Place it in the form, with light-DOM children
 * that match the contract below, or use the `RuiAttachmentList` view and `RuiAttachmentInput`.
 *
 * Files come from the input, or are dropped or pasted anywhere in the form. The input holds them all, so the form sends
 * them. With `upload` the element uploads each file, and the form sends the string that gave.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-ref="list"]` — empty `<ul>`; the host renders one item per file.
 * - in the form, `<input type="file">` — its `name`, `accept`, `multiple` and `disabled` apply. Hide it visually, not with
 *   `hidden`: the browser cannot say why such an input holds the form back.
 *
 * Optional:
 * - `[data-ref="message"]` — `role="status"`; host writes refused files.
 *
 * Host sets `data-dragging` on the form while files are over it.
 *
 * @element rui-attachment-list
 * @attr {string} name - Name of its file input, for a form with more than one.
 * @attr {number} max-size - Largest file, in bytes. `0` is no limit. Default: `0`.
 * @attr {number} max-files - Most files with `multiple`. `0` is no limit. Default: `0`.
 * @attr {boolean} manual - Waits with the uploads for `startUploads()`. Default: `false`.
 * @attr {string} locale - Language of the file sizes. Default: the browser's.
 * @attr {string} remove-label - Name of a remove button. Default: `Remove {label}`.
 * @attr {string} type-error-text - Default: `{name} is not an accepted type.`
 * @attr {string} size-error-text - Default: `{name} is larger than {size}.`
 * @attr {string} count-error-text - Default: `{name} was not added. The limit is {count}.`
 * @fires rui-file-reject - Files were refused; `detail.rejected` lists each `file` with a `reason`: `type`, `size` or
 * `count`.
 *
 * @remarks
 * Listen to `input` or `change` of the form, which follow a choice, a drop, a paste, a removal and the end of an upload.
 *
 * Out of the page, the uploads stop and the files wait. They start anew if the element comes back; those of
 * `startUploads()` wait for the next call.
 */
@customElement('rui-attachment-list')
export class RuiAttachmentList extends AttachmentsHostElement {
	declare readonly [JSX_PROPS]?: RuiAttachmentListProps;

	@prop({ type: String, defaultValue: '' }) name: string;

	protected override findInput(): HTMLInputElement | null {
		for (const control of this.closest('form')?.elements ?? []) {
			const isFileInput = control instanceof HTMLInputElement && control.type === 'file';
			if (isFileInput && (!this.name || control.name === this.name)) return control;
		}
		return null;
	}

	protected override findDropTarget(): HTMLElement | null {
		return this.closest('form');
	}

	protected override findPasteTarget(): HTMLElement | null {
		return this.closest('form');
	}

	protected override findPicture(id: string): string | null {
		return this.preview(id);
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-attachment-list': RuiAttachmentList;
	}
}
