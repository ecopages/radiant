import { createRoot } from '@ecopages/jsx';
import { RadiantElement, event, onEvent, onUpdated, prop, ref } from '@ecopages/radiant';
import type { EventEmitter } from '@ecopages/radiant/tools/event-emitter';
import { formatFileSize } from '@/lib/file-size';
import { resolveLocale } from '@/lib/intl/locale';
import {
	createAttachmentsController,
	type Attachment,
	type AttachmentStartOptions,
	type AttachmentState,
	type AttachmentUpload,
	type RuiFileRejection,
	type RuiFileRejectionReason,
} from '../../../controllers/attachments-controller';
import { AttachmentCard, RuiAttachmentRemove, RuiAttachmentRetry, RuiAttachmentStop } from '../attachment/attachment';
import { createAnnouncerController } from '../../../controllers/announcer-controller';
import { formatRemoveLabel } from './remove-label';

/** The words for an upload. `{name}` stands for the file. */
export type RuiUploadTexts = {
	/** Default: `Waiting`. */
	waiting: string;
	/** Default: `Uploading`. */
	uploading: string;
	/** Read out by a screen reader after the file name. Default: `Uploaded`. */
	done: string;
	/** Says what went wrong, or makes it from what the upload was rejected with. Default: `Not uploaded`. */
	error: string | ((error: unknown, file: File) => string);
	/** Default: `Stopped`. */
	stopped: string;
	/** Name of the button that stops an upload. Default: `Stop upload`. */
	stop: string;
	/** Button of a failed or stopped upload. Default: `Try again`. */
	retry: string;
	/** Why the form is not sent while a file is on its way. Default: `{name} is not uploaded yet.` */
	pending: string;
	/** Why the form is not sent with a failed or stopped file. Default: `{name} was not uploaded. Try again, or remove it.` */
	blocked: string;
};

export type AttachmentsHostProps = {
	/** Largest file, in bytes. `0` is no limit. Default: `0`. */
	maxSize?: number;
	/** Most files with `multiple`. `0` is no limit. Default: `0`. */
	maxFiles?: number;
	/**
	 * Uploads a file and gives the string the form sends in its place. Leave it out to send the files in the form.
	 *
	 * @remarks The form is held back while a file is on its way, failed or was stopped.
	 */
	upload?: AttachmentUpload;
	/** Waits with the uploads for `startUploads()`. Default: `false`. */
	manual?: boolean;
	/** The words for an upload, where they differ from the English ones. */
	uploadTexts?: Partial<RuiUploadTexts>;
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

/**
 * Milliseconds in which a second press counts as part of the first.
 *
 * @remarks Longer than the pause in a double press.
 */
const DOUBLE_PRESS_MS = 500;

export type RuiFileUploadRejectDetail = { rejected: RuiFileRejection[] };

const UPLOAD_TEXTS: RuiUploadTexts = {
	waiting: 'Waiting',
	uploading: 'Uploading',
	done: 'Uploaded',
	error: 'Not uploaded',
	stopped: 'Stopped',
	stop: 'Stop upload',
	retry: 'Try again',
	pending: '{name} is not uploaded yet.',
	blocked: '{name} was not uploaded. Try again, or remove it.',
};

/**
 * What `rui-file-upload` and `rui-attachment-list` share: the files of a file input, their uploads, and the list.
 *
 * @remarks
 * The host renders one item per file into `[data-ref="list"]`, and writes refused files into `[data-ref="message"]`. A
 * subclass says which input it is for, and which areas take files.
 */
export abstract class AttachmentsHostElement extends RadiantElement {
	@prop({ type: Number, defaultValue: 0 }) maxSize: number;
	@prop({ type: Number, defaultValue: 0 }) maxFiles: number;
	@prop({ type: Object, attribute: false }) upload?: AttachmentUpload;
	@prop({ type: Boolean, defaultValue: false }) manual: boolean;
	@prop({ type: Object, attribute: false }) uploadTexts?: Partial<RuiUploadTexts>;
	@prop({ type: String }) locale?: string;
	@prop({ type: String, defaultValue: 'Remove {label}' }) removeLabel: string;
	@prop({ type: String, defaultValue: '{name} is not an accepted type.' }) typeErrorText: string;
	@prop({ type: String, defaultValue: '{name} is larger than {size}.' }) sizeErrorText: string;
	@prop({ type: String, defaultValue: '{name} was not added. The limit is {count}.' }) countErrorText: string;

	@ref('list') listTarget: HTMLElement | null;
	@ref('message') messageTarget: HTMLElement | null;

	@event({ name: 'rui-file-reject', bubbles: true, composed: true })
	rejectEvent: EventEmitter<RuiFileUploadRejectDetail>;

	private readonly controller = createAttachmentsController(this, {
		getInput: () => this.findInput(),
		getDropTarget: () => this.findDropTarget(),
		getPasteTarget: () => this.findPasteTarget(),
		getLimits: () => this,
		getUpload: () => this.upload,
		getManual: () => this.manual,
		getBlockedText: ({ file, state }) => this.uploadText(canRetry(state) ? 'blocked' : 'pending', file),
		onChange: (attachments) => this.onAttachmentsChange(attachments),
		onReject: (rejected) => {
			this.rejected = rejected;
			this.listenToForm();
			this.showMessage(rejected.map((rejection) => this.describe(rejection)).join(' '));
			this.rejectEvent.emit({ rejected });
		},
	});
	private listRoot: { list: HTMLElement; root: ReturnType<typeof createRoot> } | null = null;
	private readonly announcer = createAnnouncerController(this, { getContainer: () => this });
	private shown: readonly Attachment[] = [];
	/** The files that were refused last. */
	private rejected: readonly RuiFileRejection[] = [];
	private form: HTMLFormElement | null = null;
	/** When which file was last stopped or tried again, on the clock of `event.timeStamp`. */
	private lastPress = { id: '', time: -Infinity };

	/**
	 * @remarks
	 * On the form itself, because a reset does not leave a shadow root. A later listener can still prevent it, and the app
	 * can add files right after it, hence the timeout.
	 */
	private readonly onFormReset = (event: Event): void => {
		const { rejected } = this;
		setTimeout(() => {
			if (!event.defaultPrevented && rejected === this.rejected) this.showMessage('');
		}, 0);
	};

	constructor() {
		super();
		this.registerCleanupCallback(() => this.listenToForm(null));
	}

	private listenToForm(form = this.findInput()?.form ?? null): void {
		if (form === this.form) return;
		this.form?.removeEventListener('reset', this.onFormReset);
		form?.addEventListener('reset', this.onFormReset);
		this.form = form;
	}

	protected abstract findInput(): HTMLInputElement | null;
	protected abstract findDropTarget(): HTMLElement | null;
	protected abstract findPasteTarget(): HTMLElement | null;

	protected isDisabled(): boolean {
		return this.findInput()?.disabled === true;
	}

	/** Address of a small picture for a file of the list. */
	protected findPicture(_id: string): string | null {
		return null;
	}

	/** An object URL that ends with the file in the list, or `null` for a file that is no picture. */
	protected preview(id: string): string | null {
		return this.controller.preview(id);
	}

	protected override onConnected(): void {
		this.announcer.prepare();
		this.controller.sync();
		this.listenToForm();
		this.renderList();
	}

	/** The files with the state of their uploads. */
	get attachments(): readonly Attachment[] {
		return this.controller.attachments;
	}

	/** The chosen files. Assigning replaces them without an event; more than one needs `multiple`. */
	get files(): File[] {
		return this.attachments.map(({ file }) => file);
	}

	set files(files: readonly File[]) {
		this.controller.setFiles(files);
	}

	/** What the form sends for each file: what its upload gave, or else the file. */
	get value(): (File | string)[] {
		return this.attachments.map(({ file, value }) => value ?? file);
	}

	/** Takes a file out of the selection and tells the form, as if the user removed it. */
	removeFile(file: File): void {
		const attachment = this.attachments.find((other) => other.file === file);
		if (attachment) this.controller.remove(attachment.id);
	}

	/**
	 * Starts the uploads that wait, and resolves once none is on its way: `true` when every file is done.
	 *
	 * @remarks
	 * It does not repeat a failed or stopped upload; the person does, with the button of that file. Abort `signal` when the
	 * person stops the send: the uploads this started stop, their files wait again, and it resolves with `false`.
	 */
	startUploads(options?: AttachmentStartOptions): Promise<boolean> {
		return this.controller.startUploads(options);
	}

	@onUpdated(['upload', 'manual'])
	onUploadUpdated(): void {
		this.controller.sync();
	}

	@onUpdated(['removeLabel', 'locale', 'uploadTexts'])
	onPresentationUpdated(): void {
		this.renderList();
	}

	@onEvent({ selector: '[data-file-remove]', type: 'click' })
	onRemoveClick(event: PointerEvent): void {
		const { id, index } = this.locate(event);
		if (this.isSecondPress(event, id)) return;
		this.controller.remove(id);
		const buttons = this.querySelectorAll<HTMLElement>('[data-file-remove]');
		(buttons[Math.min(index, buttons.length - 1)] ?? this.findInput())?.focus();
	}

	@onEvent({ selector: '[data-file-stop]', type: 'click' })
	onStopClick(event: PointerEvent): void {
		const { id } = this.locate(event);
		if (this.isSecondPress(event, id)) return;
		this.lastPress = { id, time: event.timeStamp };
		this.controller.stop(id);
	}

	/** @remarks The button goes away, so focus moves to the one next to it, or to the file where the input is disabled. */
	@onEvent({ selector: '[data-file-retry]', type: 'click' })
	onRetryClick(event: PointerEvent): void {
		const { id, item } = this.locate(event);
		if (this.isSecondPress(event, id)) return;
		this.lastPress = { id, time: event.timeStamp };
		focusFile(item, this.isDisabled() ? null : item.querySelector<HTMLElement>('[data-file-remove]:enabled'));
		this.controller.retry(id);
	}

	/** @remarks Enter that is held down would press the button focus moved to: try again, and then remove. */
	@onEvent({ selector: '[data-file] button', type: 'keydown' })
	onButtonKeydown(event: KeyboardEvent): void {
		if (event.key === 'Enter' && event.repeat) event.preventDefault();
	}

	/**
	 * Whether this belongs to a double or triple press on a button of the file that went away with the first part.
	 *
	 * @remarks
	 * Stop and try again take each other's place at once, so a double click lands on the other one, and focus moves on, so
	 * a double Enter does too. For a mouse the browser tells it by `detail`, which follows the user's double click speed.
	 * Not every browser counts taps there, and a key has `detail` 0, so for those the time tells.
	 */
	private isSecondPress(event: PointerEvent, id: string): boolean {
		if (this.lastPress.id !== id) return false;
		return event.pointerType === 'mouse'
			? event.detail > 1
			: event.timeStamp - this.lastPress.time < DOUBLE_PRESS_MS;
	}

	private locate(event: Event): { id: string; index: number; item: HTMLElement } {
		const item = (event.target as Element).closest<HTMLElement>('[data-file]')!;
		const id = item.dataset.file!;
		return { id, index: this.attachments.findIndex((attachment) => attachment.id === id), item };
	}

	/** @remarks A refused file stays mentioned until the person changes the list, however far an upload gets meanwhile. */
	private onAttachmentsChange(attachments: readonly Attachment[]): void {
		const before = new Map(this.shown.map((attachment) => [attachment.id, attachment]));
		this.shown = attachments;
		if (attachments.length !== before.size || attachments.some(({ id }) => !before.has(id))) this.showMessage('');
		this.renderList();
		if (!this.upload) return;
		for (const { id, file, state, error } of attachments) {
			const isOutcome = state === 'done' || canRetry(state);
			if (isOutcome && before.get(id)?.state !== state) {
				this.announcer.announce(`${file.name}: ${this.uploadText(state, file, error)}`);
			}
		}
	}

	private uploadText(key: keyof RuiUploadTexts, file: File, error?: unknown): string {
		const text = this.uploadTexts?.[key] ?? UPLOAD_TEXTS[key];
		return typeof text === 'function' ? text(error, file) : text.replaceAll('{name}', () => file.name);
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
			.replaceAll('{count}', () => String(this.findInput()?.multiple ? this.maxFiles : 1));
	}

	private showMessage(text: string): void {
		if (this.messageTarget) this.messageTarget.textContent = text;
	}

	/**
	 * @remarks
	 * A stop button with focus goes away when its upload ends. Focus moves to the button that tries again, or else to the
	 * file itself: on the remove button, an Enter meant for the stop button would delete the file. It is read from the
	 * root, since `:focus` matches nothing while the window is in the background.
	 */
	protected renderList(): void {
		const list = this.listTarget;
		if (!list) return;
		if (this.listRoot?.list !== list) {
			this.listRoot = { list, root: createRoot(list) };
		}
		const { attachments } = this;
		const root = this.getRootNode() as Document | ShadowRoot;
		const focused = root.activeElement;
		const item =
			focused?.matches('[data-file-stop]') && list.contains(focused)
				? focused.closest<HTMLElement>('[data-file]')
				: null;
		this.listRoot.root.render(attachments.map((attachment) => this.renderItem(attachment)));
		if (item?.isConnected && !item.contains(root.activeElement)) {
			focusFile(item, item.querySelector<HTMLElement>('[data-file-retry]'));
		}
	}

	private renderItem({ id, file, progress, error, ...attachment }: Attachment) {
		const state = this.upload ? attachment.state : undefined;
		const picture = this.findPicture(id);
		const retry = this.uploadText('retry', file);
		return (
			<AttachmentCard
				key={id}
				as="li"
				data-file={id}
				name={file.name}
				state={state}
				progress={progress}
				stateText={state && this.uploadText(state, file, error)}
				media={
					picture ? (
						<img class="rui-attachment__picture" src={picture} alt="" loading="lazy" decoding="async" />
					) : undefined
				}
				description={formatFileSize(file.size, resolveLocale(this.locale))}
				actions={
					<>
						{state === 'uploading' ? (
							<RuiAttachmentStop
								label={`${this.uploadText('stop', file)}: ${file.name}`}
								data-file-stop
							/>
						) : null}
						{state && canRetry(state) ? (
							<RuiAttachmentRetry label={`${retry}: ${file.name}`} data-file-retry>
								{retry}
							</RuiAttachmentRetry>
						) : null}
						<RuiAttachmentRemove
							label={formatRemoveLabel(this.removeLabel, file.name)}
							disabled={this.isDisabled()}
							data-file-remove
						/>
					</>
				}
			/>
		);
	}
}

/** Focuses a button of the file, or the file itself without one. */
function focusFile(item: HTMLElement, button: HTMLElement | null): void {
	if (!button) item.tabIndex = -1;
	(button ?? item).focus();
}

function canRetry(state: AttachmentState): boolean {
	return state === 'error' || state === 'stopped';
}
