import { createRoot, type JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, bindTo, customElement, event, onEvent, onUpdated, prop, ref } from '@ecopages/radiant';
import type { EventEmitter } from '@ecopages/radiant/tools/event-emitter';
import { announceControlConnect, readValidity, registerCatalogControl } from '@/lib/form/control-protocol';
import { disabledMembers } from '@/lib/form/value-adapters';
import { resolveLocale } from '@/lib/intl/locale';
import { nonEmpty } from '@/lib/non-empty';
import { createEventListenerController } from '../../../controllers/event-listener-controller';
import { isResetBy } from '../shared/form-owner';
import { acceptFiles, type RuiFileRejection, type RuiFileRejectionReason } from './accept-files';
import { FileUploadItems } from './file-upload-items';
import { formatFileSize } from './file-size';

export type { RuiFileRejection, RuiFileRejectionReason } from './accept-files';

export type RuiFileUploadProps = {
	/** Name the files are submitted under. */
	name?: string;
	/** Takes several files; a later choice adds to the earlier one. Default: `false`. */
	multiple?: boolean;
	/** Accepted types, as on a native file input. Applied to dropped files too. */
	accept?: string;
	/** Largest file, in bytes. `0` is no limit. Default: `0`. */
	maxSize?: number;
	/** Most files with `multiple`. `0` is no limit. Default: `0`. */
	maxFiles?: number;
	required?: boolean;
	disabled?: boolean;
	/** Language of the file sizes. Default: the browser's. */
	locale?: string;
	/** Name of a file's remove button, where `{label}` is the file. Default: `Remove {label}`. */
	removeLabel?: string;
	/** Shown when a type is refused, with `{name}`. */
	typeErrorText?: string;
	/** Shown when a file is too large, with `{name}` and `{size}`, the limit. */
	sizeErrorText?: string;
	/** Shown when there are too many files, with `{name}` and `{count}`, the limit. */
	countErrorText?: string;
};

/** What the app reports about a file it is uploading. */
export type RuiFileUploadStatus = {
	/** Percentage done, or `null` while the amount is unknown. Omit it to hide the bar. */
	progress?: number | null;
	/** Why the upload failed. */
	error?: string;
};

export type RuiFileUploadRejectDetail = { rejected: RuiFileRejection[] };

export const FILE_UPLOAD_TYPE_ERROR = '{name} is not an accepted type.';
export const FILE_UPLOAD_SIZE_ERROR = '{name} is larger than {size}.';
export const FILE_UPLOAD_COUNT_ERROR = '{name} was not added. The limit is {count}.';

registerCatalogControl('rui-file-upload', {
	events: 'members',
	read: (host) => (host as RuiFileUpload).files,
	write: (host, value) => {
		(host as RuiFileUpload).files = Array.isArray(value) ? value : [];
	},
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
 * applies `accept` and the limits to dropped files, and shows the list. It sends nothing: upload the files yourself and
 * call `report()`.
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
 * - `[data-ref="message"]` — `role="status"`; host writes refused files and failed uploads.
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
 * @attr {string} locale - Language of the file sizes. Default: the browser's.
 * @attr {string} remove-label - Name of a remove button. Default: `Remove {label}`.
 * @attr {string} type-error-text - Default: `{name} is not an accepted type.`
 * @attr {string} size-error-text - Default: `{name} is larger than {size}.`
 * @attr {string} count-error-text - Default: `{name} was not added. The limit is {count}.`
 * @fires rui-file-reject - Files were refused; `detail.rejected` lists each `file` with a `reason`: `type`, `size` or
 * `count`.
 *
 * @remarks
 * Read `files` on the input's `input` or `change`, which bubble and also follow a removal. In a `RuiField` the value is
 * an array of `File`.
 *
 * `report(file, { progress, error })` replaces what is shown for a file.
 *
 * @cssprop --rui-file-upload-surface - Drop area background. Default: `--background`.
 * @cssprop --rui-file-upload-surface-active - While files are over it. Default: `--primary-container`.
 * @cssprop --rui-file-upload-radius - Corner radius. Default: `--radius-container`.
 * @cssprop --rui-file-upload-padding - Inner space. Default: `--space-6`.
 */
@customElement('rui-file-upload')
export class RuiFileUpload extends RadiantElement {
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

	@prop({ type: Number, defaultValue: 0 }) maxSize: number;
	@prop({ type: Number, defaultValue: 0 }) maxFiles: number;
	@prop({ type: String }) locale?: string;
	@prop({ type: String, defaultValue: 'Remove {label}' }) removeLabel: string;
	@prop({ type: String, defaultValue: FILE_UPLOAD_TYPE_ERROR }) typeErrorText: string;
	@prop({ type: String, defaultValue: FILE_UPLOAD_SIZE_ERROR }) sizeErrorText: string;
	@prop({ type: String, defaultValue: FILE_UPLOAD_COUNT_ERROR }) countErrorText: string;

	@ref('input') inputTarget: HTMLInputElement | null;
	@ref('list') listTarget: HTMLElement | null;
	@ref('dropzone') dropzoneTarget: HTMLElement | null;
	@ref('message') messageTarget: HTMLElement | null;

	@event({ name: 'rui-file-reject', bubbles: true, composed: true })
	rejectEvent: EventEmitter<RuiFileUploadRejectDetail>;

	private selection: readonly File[] = [];
	private readonly statuses = new WeakMap<File, RuiFileUploadStatus>();
	private listRoot: { list: HTMLElement; root: ReturnType<typeof createRoot> } | null = null;

	/** Takes a new choice before any bubble listener reads it. */
	constructor() {
		super();
		createEventListenerController(this, {
			getTarget: () => this,
			type: ['input', 'change'],
			options: { capture: true },
			listener: (event) => {
				if (event.target === this.inputTarget) this.takeChoice();
			},
		});
	}

	protected override onConnected(): void {
		this.selection = Array.from(this.inputTarget?.files ?? []);
		this.renderList();
		announceControlConnect(this);
	}

	/** The chosen files. Assigning replaces them without an event; anything but an empty list needs `multiple` for more than one. */
	get files(): File[] {
		return [...this.selection];
	}

	set files(files: readonly File[]) {
		this.selection = files;
		if (this.inputTarget) {
			const transfer = new DataTransfer();
			for (const file of files) transfer.items.add(file);
			this.inputTarget.files = transfer.files;
		}
		this.renderList();
	}

	/** Replaces what is shown for a file: its progress, or why it failed. `{}` clears both. */
	report(file: File, status: RuiFileUploadStatus): void {
		this.statuses.set(file, status);
		if (status.error) this.showMessage(`${file.name}: ${status.error}`);
		this.renderList();
	}

	/** Takes a file out of the selection and tells the form, as if the user removed it. */
	removeFile(file: File): void {
		this.files = this.selection.filter((other) => other !== file);
		this.inputTarget?.dispatchEvent(new Event('input', { bubbles: true }));
		this.inputTarget?.dispatchEvent(new Event('change', { bubbles: true }));
	}

	@onUpdated(['disabled', 'removeLabel', 'locale'])
	onPresentationUpdated(): void {
		this.renderList();
	}

	/** @remarks The event fires before the browser empties the input, hence the timeout. */
	@onEvent({ document: true, type: 'reset' })
	onFormReset(event: Event): void {
		if (event.target instanceof HTMLFormElement && isResetBy(event.target, this, this.inputTarget)) {
			setTimeout(() => {
				this.showMessage('');
				this.files = [];
			}, 0);
		}
	}

	@onEvent({ selector: '[data-file-remove]', type: 'click' })
	onRemoveClick(event: Event): void {
		const button = (event.target as Element).closest<HTMLElement>('[data-file-remove]')!;
		const index = Number(button.dataset.fileRemove);
		this.showMessage('');
		this.removeFile(this.selection[index]);
		const buttons = this.querySelectorAll<HTMLElement>('[data-file-remove]');
		(buttons[Math.min(index, buttons.length - 1)] ?? this.inputTarget)?.focus();
	}

	@onEvent({ ref: 'dropzone', type: 'dragenter' })
	@onEvent({ ref: 'dropzone', type: 'dragover' })
	onDragOver(event: DragEvent): void {
		const holdsFiles = event.dataTransfer?.types.includes('Files') === true;
		this.dropzoneTarget?.toggleAttribute('data-dragging', holdsFiles && !this.disabled);
	}

	@onEvent({ ref: 'dropzone', type: 'dragleave' })
	@onEvent({ ref: 'dropzone', type: 'drop' })
	onDragEnd(event: DragEvent): void {
		const within = event.relatedTarget instanceof Node && this.dropzoneTarget?.contains(event.relatedTarget);
		if (event.type === 'drop' || !within) this.dropzoneTarget?.removeAttribute('data-dragging');
	}

	private takeChoice(): void {
		const chosen = Array.from(this.inputTarget?.files ?? []);
		if (chosen.length === this.selection.length && chosen.every((file, index) => file === this.selection[index])) {
			return;
		}
		const { files, rejected } = acceptFiles(this.selection, chosen, this);
		this.files = files;
		this.showMessage(rejected.map((rejection) => this.describe(rejection)).join(' '));
		if (rejected.length > 0) this.rejectEvent.emit({ rejected });
	}

	private describe({ file, reason }: RuiFileRejection): string {
		const texts: Record<RuiFileRejectionReason, string> = {
			type: this.typeErrorText,
			size: this.sizeErrorText,
			count: this.countErrorText,
		};
		return texts[reason]
			.replaceAll('{name}', () => file.name)
			.replaceAll('{size}', () => formatFileSize(this.maxSize, resolveLocale(this.locale)))
			.replaceAll('{count}', () => String(this.multiple ? this.maxFiles : 1));
	}

	private showMessage(text: string): void {
		if (this.messageTarget) this.messageTarget.textContent = text;
	}

	private renderList(): void {
		const list = this.listTarget;
		if (!list) return;
		if (this.listRoot?.list !== list) {
			this.listRoot = { list, root: createRoot(list) };
		}
		list.hidden = this.selection.length === 0;
		this.listRoot.root.render(
			<FileUploadItems
				files={this.selection.map((file) => ({
					name: file.name,
					size: formatFileSize(file.size, resolveLocale(this.locale)),
					...this.statuses.get(file),
				}))}
				removeLabel={this.removeLabel}
				disabled={this.disabled}
			/>,
		);
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-file-upload': RuiFileUpload;
	}
}
