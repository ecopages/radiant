import type { JSX_PROPS } from '@ecopages/jsx';
import { bindTo, customElement, onUpdated, prop, ref } from '@ecopages/radiant';
import { announceControlConnect, readValidity, registerCatalogControl } from '@/lib/form/control-protocol';
import { disabledMembers } from '@/lib/form/value-adapters';
import { nonEmpty } from '@/lib/non-empty';
import { AttachmentsHostElement, type AttachmentsHostProps } from '../shared/attachments-host';

export type RuiFileUploadProps = AttachmentsHostProps & {
	/** Name the files are submitted under. */
	name?: string;
	/** Takes several files; a later choice adds to the earlier one. Default: `false`. */
	multiple?: boolean;
	/** Accepted types, as on a native file input. Applied to dropped files too. */
	accept?: string;
	required?: boolean;
	disabled?: boolean;
};

registerCatalogControl('rui-file-upload', {
	events: 'members',
	read: (host) => (host as RuiFileUpload).value,
	write: (host, value) => (host as RuiFileUpload).writeValue(Array.isArray(value) ? value : []),
	disabled: disabledMembers('input[type="file"]'),
	validity: (host) => {
		const input = (host as RuiFileUpload).inputTarget;
		return input ? readValidity(input) : undefined;
	},
});

/**
 * `<rui-file-upload>` — a file input with a drop area and a list of the chosen files.
 *
 * The custom element is a behavior host: it does not render the drop area.
 * Import the script and place light-DOM children that match the contract below,
 * or use `RuiFileUpload`, which stamps the same targets.
 *
 * The native `<input type="file">` holds the files, so a plain form submits them, the browser checks `required`, and
 * choosing by keyboard or dropping on the input works before the script runs. The element adds to an earlier choice,
 * applies `accept` and the limits to dropped files, and shows the list. With `upload` it uploads each file, and the form
 * sends the string that gave.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-ref="input"]` — native `<input type="file" data-rui-control>`. Host syncs `name`, `multiple`, `accept`,
 *   `required`, `disabled` and its files.
 * - `[data-ref="list"]` — empty `<ul>`; the host renders one item per file.
 *
 * Optional:
 * - `[data-ref="dropzone"]` — the area around the input. Host sets `data-dragging` while files are over it.
 * - `[data-ref="message"]` — `role="status"`; host writes refused files.
 *
 * Nested hosts: none.
 *
 * @element rui-file-upload
 * @attr {string} name - Name the files are submitted under.
 * @attr {boolean} multiple - Takes several files. Default: `false`.
 * @attr {string} accept - Accepted types, as on a native file input.
 * @attr {number} max-size - Largest file, in bytes. `0` is no limit. Default: `0`.
 * @attr {number} max-files - Most files with `multiple`. `0` is no limit. Default: `0`.
 * @attr {boolean} required - Needs a file. Default: `false`.
 * @attr {boolean} disabled - Default: `false`.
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
 * Read `files` or `attachments` on the input's `input` or `change`, which bubble and also follow a removal and the end of
 * an upload. In a `RuiField` the value is an array of `File`, or of strings with `upload`, which is a property.
 *
 * Out of the page, the uploads stop and the files wait. They start anew if the element comes back; those of
 * `startUploads()` wait for the next call.
 *
 * @cssprop --rui-file-upload-surface - Drop area background. Default: `--background`.
 * @cssprop --rui-file-upload-surface-active - While files are over it. Default: `--primary-container`.
 * @cssprop --rui-file-upload-radius - Corner radius. Default: `--radius-container`.
 * @cssprop --rui-file-upload-padding - Inner space. Default: `--space-6`.
 */
@customElement('rui-file-upload')
export class RuiFileUpload extends AttachmentsHostElement {
	declare readonly [JSX_PROPS]?: RuiFileUploadProps;

	@prop({ type: String, reflect: true, defaultValue: '' })
	@bindTo({ ref: 'input', attr: 'name', map: nonEmpty })
	name: string;

	@prop({ type: Boolean, reflect: true, defaultValue: false })
	@bindTo({ ref: 'input', prop: 'multiple' })
	multiple: boolean;

	@prop({ type: String, reflect: true, defaultValue: '' })
	@bindTo({ ref: 'input', attr: 'accept', map: nonEmpty })
	accept: string;

	@prop({ type: Boolean, reflect: true, defaultValue: false })
	@bindTo({ ref: 'input', prop: 'required' })
	required: boolean;

	@prop({ type: Boolean, reflect: true, defaultValue: false })
	@bindTo({ ref: 'input', prop: 'disabled' })
	disabled: boolean;

	@ref('input') inputTarget: HTMLInputElement | null;
	@ref('dropzone') dropzoneTarget: HTMLElement | null;

	protected override onConnected(): void {
		super.onConnected();
		announceControlConnect(this);
	}

	protected override findInput(): HTMLInputElement | null {
		return this.inputTarget;
	}

	protected override findDropTarget(): HTMLElement | null {
		return this.dropzoneTarget;
	}

	protected override findPasteTarget(): HTMLElement | null {
		return null;
	}

	protected override isDisabled(): boolean {
		return this.disabled;
	}

	/** Takes back what the form read from `value`: a string keeps the file whose upload gave it. */
	writeValue(value: readonly unknown[]): void {
		const files = value.map((item) => {
			return item instanceof File ? item : this.attachments.find((other) => other.value === item)?.file;
		});
		this.files = files.filter((file) => file !== undefined);
	}

	@onUpdated('disabled')
	onDisabledUpdated(): void {
		this.renderList();
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-file-upload': RuiFileUpload;
	}
}
