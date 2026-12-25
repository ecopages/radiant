import { warnOnceInDevelopment } from '@ecopages/radiant/helpers/dev-warnings';
import { acceptFiles, type RuiFileRejection } from './accept-files';
import type { Controller, ControllerHost } from './controller';

export type { RuiFileRejection, RuiFileRejectionReason } from './accept-files';

/**
 * Where the upload of a file is. A file is `done` at once when the app gives no upload, and `stopped` when the person
 * stopped its upload.
 */
export type AttachmentState = 'waiting' | 'uploading' | 'stopped' | 'error' | 'done';

/** A chosen file. Replaced by a new object at each change, so it can be compared by identity. */
export type Attachment = {
	readonly id: string;
	readonly file: File;
	readonly state: AttachmentState;
	/** Whole percentage uploaded, or `null` while it is unknown. */
	readonly progress: number | null;
	/** What the upload gave, which the form sends in place of the file. */
	readonly value: string | null;
	/** What the upload was rejected with. */
	readonly error: unknown;
};

export type AttachmentUploadOptions = {
	/** Aborted when the upload is stopped, the file is removed, or nothing needs it any more. */
	signal: AbortSignal;
	/** Says how much is uploaded, as a percentage, or `null` when that is unknown. */
	report: (percent: number | null) => void;
};

/**
 * Sends one file and gives the string that stands for it, such as its key in your storage.
 *
 * @remarks An upload that throws, rejects, or gives an empty string or no string counts as failed.
 */
export type AttachmentUpload = (file: File, options: AttachmentUploadOptions) => Promise<string>;

export type AttachmentStartOptions = {
	/** Stops the uploads this call started, and puts their files back to `waiting`. */
	signal?: AbortSignal;
};

export type AttachmentLimits = {
	/** Largest file, in bytes. `0` is no limit. */
	maxSize?: number;
	/** Most files with `multiple`. `0` is no limit. */
	maxFiles?: number;
};

type UploadConfig =
	| { getUpload?: undefined; getBlockedText?: undefined }
	| {
			/** The upload, or `undefined` to let the files travel in the form. */
			getUpload: () => AttachmentUpload | undefined;
			/** Why the form cannot be sent yet, in the person's language: this file is on its way, or its upload
			 * failed or was stopped. */
			getBlockedText: (attachment: Attachment) => string;
	  };

export type AttachmentsControllerConfig = UploadConfig & {
	/**
	 * The native file input, looked up on every use. Its `accept`, `multiple`, `name`, `disabled` and form apply.
	 *
	 * @remarks Hide it visually, never with `hidden` or `display: none`: a browser cannot show why such a control blocks
	 * the form, so a send would fail in silence.
	 */
	getInput: () => HTMLInputElement | null;
	/** Takes dropped files, and gets `data-dragging` while files are over it. */
	getDropTarget?: () => HTMLElement | null;
	/** Takes pasted files. */
	getPasteTarget?: () => HTMLElement | null;
	getLimits?: () => AttachmentLimits;
	/** Waits with the uploads for `startUploads()`. Default: they start when a file is added. */
	getManual?: () => boolean;
	/** Most uploads at once. Default: `3`. */
	getParallel?: () => number;
	/** The list changed. Not called for each byte: `progress` is a whole percentage. */
	onChange: (attachments: readonly Attachment[]) => void;
	/** Files were refused. A folder counts as a refused `type`. */
	onReject?: (rejected: RuiFileRejection[]) => void;
};

type Entry = {
	attachment: Attachment;
	/** Whether an upload was asked for, which holds the form back until there is a value. */
	queued: boolean;
	/** Whether `startUploads()` asked for it, so that it goes back when every call is aborted. */
	forCall: boolean;
	run: AbortController | null;
	previewUrl: string | null;
};

/** One `startUploads()` that is not resolved yet. */
type UploadCall = { resolve: (allDone: boolean) => void };

type Areas = { drop: HTMLElement | null; paste: HTMLElement | null; stop: AbortController };

const DEFAULT_PARALLEL = 3;

/** Pictures without scripts that every browser shows. */
const PREVIEW_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif']);

let lastId = 0;

/**
 * Holds the files a person adds to a form: from the dialog, dropped or pasted. It checks them, uploads them when the app
 * gives an upload, and has the form send them.
 *
 * @remarks
 * The native file input stays the source of what the form sends. It gets every file, whatever way it came, followed by
 * the `input` and `change` events a choice in the dialog fires, so an app listens in one place. Those events also follow
 * a removal, and an upload that ends.
 *
 * With an upload, the input is invalid while a file is on its way, failed or was stopped, and the form then sends the value of each
 * file under the name of the input. A send that skips the validity, such as `form.submit()` or a `formnovalidate`
 * button, has the value where there is one and else the file.
 *
 * `destroy()` stops the uploads that run; `attach()` and `sync()` start them anew, except those of a `startUploads()`. While detached, an input whose files have values
 * blocks its form, which would otherwise send the files themselves.
 */
export class AttachmentsController implements Controller {
	private entries: Entry[] = [];
	private emitted: readonly Attachment[] = [];
	private reset: { event: Event; entries: readonly Entry[] } | null = null;
	private input: HTMLInputElement | null = null;
	private listeners: { root: Node; stop: AbortController } | null = null;
	private areas: Areas | null = null;
	private formChanges: MutationObserver | null = null;
	private blockedText = '';
	private readonly calls = new Set<UploadCall>();
	private isProgressPending = false;

	constructor(private readonly config: AttachmentsControllerConfig) {}

	get attachments(): readonly Attachment[] {
		return this.entries.map((entry) => entry.attachment);
	}

	/** Listens for files. What is in the input already is taken by `sync()`. */
	attach(): void {
		this.listen(this.input?.getRootNode() ?? document);
	}

	/**
	 * Reads the input and the config again, and starts what waits. Call it once the input can be there, such as from
	 * `onConnected`, and when the upload changed.
	 *
	 * @remarks An input that takes the place of another gets its files, and files already in it are taken as a choice.
	 */
	sync(): void {
		if (!this.listeners) return;
		this.findInput();
		this.applyUpload();
		this.commit();
	}

	/** Adds files as a choice in the dialog does: they go through the limits, and replace the file without `multiple`. */
	add(files: Iterable<File>): void {
		this.take([...files]);
	}

	/** Takes a file out and stops its upload. */
	remove(id: string): void {
		const files = this.files((entry) => entry.attachment.id !== id);
		if (files.length < this.entries.length) {
			this.setFiles(files);
			this.notify();
		}
	}

	clear(): void {
		if (this.entries.length > 0) {
			this.setFiles([]);
			this.notify();
		}
	}

	/** Replaces the list without an event or a check of the limits. A file that stays keeps its upload. */
	setFiles(files: readonly File[]): void {
		this.applyReset();
		const known = new Map(this.entries.map((entry) => [entry.attachment.file, entry]));
		const next = [...new Set(files)].map((file) => known.get(file) ?? this.createEntry(file));
		for (const entry of this.entries) {
			if (!next.includes(entry)) this.release(entry);
		}
		this.entries = next;
		this.commit();
	}

	/** Stops the upload of one file, which stays in the list until the person tries again or removes it. */
	stop(id: string): void {
		const entry = this.entries.find(({ attachment }) => attachment.id === id);
		if (!entry || (!entry.run && !isPending(entry))) return;
		this.interrupt([entry], 'stopped');
		this.commit();
		this.notify();
	}

	/** Uploads a failed or stopped file again, at once also when the uploads are started by hand. */
	retry(id: string): void {
		const entry = this.entries.find(({ attachment }) => attachment.id === id);
		if (!entry || !needsPerson(entry)) return;
		entry.queued = true;
		entry.forCall = this.isForCall();
		this.update(entry, { state: 'waiting', progress: null, error: undefined });
		this.commit();
	}

	/**
	 * Starts the uploads that wait, and resolves once none is on its way: `true` when every file is done.
	 *
	 * @remarks
	 * It does not repeat a failed or stopped upload: the person decides that. A second call while uploads run waits for
	 * the same ones, and files added meanwhile go with them. It resolves with `false` when the controller is not
	 * attached, or is destroyed meanwhile.
	 *
	 * An aborted `signal` resolves it with `false`. The uploads stop with it, unless another call still waits for them or
	 * they did not need a call to start. A host that comes back does not start them again either: the next call does.
	 */
	startUploads({ signal }: AttachmentStartOptions = {}): Promise<boolean> {
		if (!this.listeners || signal?.aborted) return Promise.resolve(false);
		return new Promise((resolve) => {
			const abort = () => this.abortCall(call);
			const call: UploadCall = {
				resolve: (allDone) => {
					signal?.removeEventListener('abort', abort);
					resolve(allDone);
				},
			};
			signal?.addEventListener('abort', abort);
			this.calls.add(call);
			for (const entry of this.entries) this.queueForCall(entry);
			this.commit();
		});
	}

	/**
	 * An object URL to show a picture, or `null` for another kind of file.
	 *
	 * @remarks It belongs to this list and ends with the file in it. A message that was sent makes its own from the file.
	 */
	preview(id: string): string | null {
		const entry = this.entries.find(({ attachment }) => attachment.id === id);
		if (!entry || !this.listeners || !PREVIEW_TYPES.has(entry.attachment.file.type)) return null;
		entry.previewUrl ??= URL.createObjectURL(entry.attachment.file);
		return entry.previewUrl;
	}

	/** Stops listening and lets the uploads go on, for a host that may be back at once because it only moves. */
	pause(): void {
		this.listeners?.stop.abort();
		this.listeners = null;
		this.areas?.stop.abort();
		this.areas?.drop?.removeAttribute('data-dragging');
		this.areas = null;
		this.formChanges?.disconnect();
		this.formChanges = null;
		const valued = this.entries.find(({ attachment }) => attachment.value !== null);
		if (valued && !this.blockedText) this.setBlockedText(this.config.getBlockedText?.(valued.attachment) ?? '');
	}

	destroy(): void {
		this.pause();
		const forCall = this.entries.filter((entry) => entry.forCall && entry.queued);
		const running = this.entries.filter((entry) => entry.run && !forCall.includes(entry));
		this.interrupt(forCall, 'waiting');
		this.interrupt(running, 'waiting', { isQueued: true });
		for (const entry of this.entries) this.release(entry);
		this.emitted = [];
		this.endCalls(false);
	}

	private endCalls(allDone: boolean): void {
		const calls = [...this.calls];
		this.calls.clear();
		for (const call of calls) call.resolve(allDone);
	}

	/** @remarks The form hears of it, because a file that waits for a send does not hold the form back. */
	private abortCall(call: UploadCall): void {
		this.calls.delete(call);
		call.resolve(false);
		if (this.calls.size > 0 || !this.isManual()) return;
		const stopped = this.entries.filter((entry) => entry.forCall && entry.queued);
		if (stopped.length === 0) return;
		this.interrupt(stopped, 'waiting');
		this.commit();
		this.notify();
	}

	private queueForCall(entry: Entry): void {
		if (entry.queued || entry.attachment.state !== 'waiting') return;
		entry.queued = true;
		entry.forCall = true;
	}

	/** @remarks The entries change before any signal, because a listener of the app can change the list, which starts what waits. */
	private interrupt(entries: readonly Entry[], state: 'waiting' | 'stopped', { isQueued = false } = {}): void {
		const runs = entries.map(({ run }) => run);
		for (const entry of entries) {
			entry.run = null;
			entry.queued = isQueued;
			entry.forCall = false;
			this.update(entry, { state, progress: null });
		}
		for (const run of runs) run?.abort();
	}

	private listen(root: Node): void {
		if (this.listeners?.root === root) return;
		this.listeners?.stop.abort();
		const stop = new AbortController();
		this.listeners = { root, stop };
		const options = { capture: true, signal: stop.signal };
		root.addEventListener('input', (event) => this.onInputEvent(event), options);
		root.addEventListener('change', (event) => this.onInputEvent(event), options);
		root.addEventListener('formdata', (event) => this.onFormData(event as FormDataEvent), options);
		root.addEventListener('reset', (event) => this.onReset(event), options);
	}

	/** @remarks On the areas themselves, so an area inside another one gets a drop first. */
	private listenToAreas(): void {
		const drop = this.config.getDropTarget?.() ?? null;
		const paste = this.config.getPasteTarget?.() ?? null;
		if (this.areas && this.areas.drop === drop && this.areas.paste === paste) return;
		this.areas?.stop.abort();
		const stop = new AbortController();
		this.areas = { drop, paste, stop };
		for (const type of ['dragenter', 'dragover', 'dragleave', 'drop'] as const) {
			drop?.addEventListener(type, (event) => this.onDrag(event, drop), { signal: stop.signal });
		}
		paste?.addEventListener('paste', (event) => this.onPaste(event), { signal: stop.signal });
	}

	private findInput(): void {
		this.listenToAreas();
		const input = this.config.getInput();
		if (!input) return;
		this.listen(input.getRootNode());
		if (input !== this.input) {
			this.input = input;
			this.blockedText = '';
			this.takeChoice();
		}
	}

	/** @remarks Before any other listener, which then finds the merged files in the input. */
	private onInputEvent(event: Event): void {
		if (event.composedPath()[0] !== this.config.getInput()) return;
		this.findInput();
		this.takeChoice();
	}

	private takeChoice(): void {
		if (this.input && !this.holdsFiles(this.input)) this.choose(Array.from(this.input.files ?? []));
	}

	private take(files: readonly File[], folders: readonly File[] = []): void {
		if (this.choose(files, folders)) this.notify();
	}

	private choose(incoming: readonly File[], folders: readonly File[] = []): boolean {
		this.findInput();
		this.applyReset();
		if (!this.input) return false;
		const { maxSize = 0, maxFiles = 0 } = this.config.getLimits?.() ?? {};
		const { accept, multiple } = this.input;
		const current = this.files();
		const { files, rejected } = acceptFiles(current, incoming, { accept, multiple, maxSize, maxFiles });
		this.setFiles(files);
		rejected.push(...folders.map((file) => ({ file, reason: 'type' as const })));
		if (rejected.length > 0) this.config.onReject?.(rejected);
		return files.some((file) => !current.includes(file));
	}

	/** @remarks Swaps only its own files, by identity, so another input of the same name keeps its own. */
	private onFormData({ formData, target }: FormDataEvent): void {
		const input = this.config.getInput();
		if (!input?.name || target !== input.form) return;
		const values = new Map(this.entries.map(({ attachment }) => [attachment.file, attachment.value]));
		const sent = formData.getAll(input.name);
		const swapped = sent.map((entry) => (entry instanceof File && values.get(entry)) || entry);
		if (swapped.every((entry, index) => entry === sent[index])) return;
		formData.delete(input.name);
		for (const entry of swapped) formData.append(input.name, entry);
	}

	/**
	 * @remarks
	 * The event fires before the browser empties the input, and a later listener can still prevent it. So the files go a
	 * task later, or with the next change to the list, which lets an app add files right after `form.reset()`.
	 */
	private onReset(event: Event): void {
		if (event.target !== this.config.getInput()?.form) return;
		this.applyReset();
		this.reset = { event, entries: this.entries };
		setTimeout(() => this.applyReset(), 0);
	}

	private applyReset(): void {
		if (!this.reset || this.reset.event.eventPhase !== Event.NONE) return;
		const { event, entries } = this.reset;
		this.reset = null;
		if (!event.defaultPrevented) this.setFiles(this.files((entry) => !entries.includes(entry)));
	}

	/** @remarks With both plain and rich text a program copied text and a picture of it, and the text is what is meant. */
	private onPaste(event: ClipboardEvent): void {
		const data = event.clipboardData;
		if (!data || event.defaultPrevented || data.files.length === 0 || !this.isEnabled()) return;
		if (data.types.includes('text/plain') && data.types.includes('text/html')) return;
		event.preventDefault();
		this.take([...data.files]);
	}

	/** @remarks A file input takes a drop itself, and `onInputEvent` hears of it. */
	private onDrag(event: DragEvent, area: HTMLElement): void {
		const { dataTransfer: data, relatedTarget } = event;
		if (event.type === 'dragleave') {
			if (!(relatedTarget instanceof Node && area.contains(relatedTarget))) area.removeAttribute('data-dragging');
			return;
		}
		const [target] = event.composedPath();
		const isOther = isFileInput(target) && target !== this.config.getInput();
		const isTaken = !data || isOther || event.defaultPrevented || !data.types.includes('Files');
		const isEnabled = this.isEnabled();
		area.toggleAttribute('data-dragging', event.type !== 'drop' && !isTaken && isEnabled);
		if (isTaken || isFileInput(target)) return;
		event.preventDefault();
		if (event.type !== 'drop') data.dropEffect = isEnabled ? 'copy' : 'none';
		else if (isEnabled) this.takeDrop(data);
	}

	private takeDrop(data: DataTransfer): void {
		const files: File[] = [];
		const folders: File[] = [];
		for (const item of data.items) {
			const file = item.kind === 'file' ? item.getAsFile() : null;
			if (file) (item.webkitGetAsEntry()?.isDirectory ? folders : files).push(file);
		}
		this.take(files, folders);
	}

	private isEnabled(): boolean {
		return this.config.getInput()?.matches(':enabled') === true;
	}

	private files(keep: (entry: Entry) => boolean = () => true): File[] {
		return this.entries.filter(keep).map(({ attachment }) => attachment.file);
	}

	private createEntry(file: File): Entry {
		const hasUpload = Boolean(this.config.getUpload?.());
		lastId += 1;
		return {
			attachment: {
				id: `attachment-${lastId}`,
				file,
				state: hasUpload ? 'waiting' : 'done',
				progress: null,
				value: null,
				error: undefined,
			},
			queued: hasUpload && this.isStarted(),
			forCall: this.isForCall(),
			run: null,
			previewUrl: null,
		};
	}

	private isStarted(): boolean {
		return !this.isManual() || this.calls.size > 0;
	}

	private isForCall(): boolean {
		return this.isManual() && this.calls.size > 0;
	}

	private isManual(): boolean {
		return this.config.getManual?.() === true;
	}

	/** Moves the files to where they stand with or without an upload, after the app gave or took one. */
	private applyUpload(): void {
		const hasUpload = Boolean(this.config.getUpload?.());
		for (const entry of this.entries) {
			const { state, value } = entry.attachment;
			if (!this.isManual()) entry.forCall = false;
			if (hasUpload && state === 'done' && value === null) {
				this.update(entry, { state: 'waiting' });
				this.queueStarted(entry);
			} else if (hasUpload && state === 'waiting') {
				this.queueStarted(entry);
			} else if (!hasUpload && (state !== 'done' || value !== null)) {
				entry.run?.abort();
				entry.run = null;
				entry.queued = false;
				this.update(entry, { state: 'done', progress: null, value: null, error: undefined });
			}
		}
	}

	private queueStarted(entry: Entry): void {
		if (!this.isManual()) entry.queued = true;
		else if (this.isForCall()) this.queueForCall(entry);
	}

	private update(entry: Entry, change: Partial<Attachment>): void {
		entry.attachment = { ...entry.attachment, ...change };
	}

	private release(entry: Entry): void {
		const { run, previewUrl } = entry;
		entry.run = null;
		entry.previewUrl = null;
		run?.abort();
		if (previewUrl) URL.revokeObjectURL(previewUrl);
	}

	/** Brings the uploads, the input and the listener in line with the list. */
	private commit(): void {
		if (!this.listeners) return;
		this.startNext();
		this.writeInput();
		this.watchForm();
		this.emitChange();
		const isBusy = this.entries.some((entry) => entry.run !== null || isPending(entry));
		if (!isBusy) this.endCalls(this.entries.every(({ attachment }) => attachment.state === 'done'));
	}

	/** @remarks Looks at the list anew for each file, because `upload` can change it. */
	private startNext(): void {
		const upload = this.config.getUpload?.();
		if (!upload) return;
		const parallel = this.config.getParallel?.() ?? DEFAULT_PARALLEL;
		while (this.listeners) {
			const next = this.entries.find(isPending);
			if (!next || this.entries.filter(({ run }) => run).length >= parallel) return;
			this.start(next, upload);
		}
	}

	/** @remarks An upload whose file was removed can still report and settle, so each checks that it is the current one. */
	private start(entry: Entry, upload: AttachmentUpload): void {
		const run = new AbortController();
		const { file } = entry.attachment;
		entry.run = run;
		this.update(entry, { state: 'uploading', progress: null });

		const report = (percent: number | null) => {
			const progress = percent !== null && Number.isFinite(percent) ? Math.floor(clampPercent(percent)) : null;
			if (entry.run !== run || progress === entry.attachment.progress) return;
			this.update(entry, { progress });
			this.emitProgress();
		};
		const settle = (change: Partial<Attachment>) => {
			if (entry.run !== run) return;
			entry.run = null;
			entry.queued = false;
			this.update(entry, { ...change, progress: null });
			this.commit();
			this.notify();
		};
		new Promise<string>((resolve) => resolve(upload(file, { signal: run.signal, report }))).then(
			(value: unknown) => settle(readValue(value)),
			(error: unknown) => settle({ state: 'error', error }),
		);
	}

	private writeInput(): void {
		const { input } = this;
		if (!input) return;
		if (!this.holdsFiles(input)) {
			const transfer = new DataTransfer();
			for (const { attachment } of this.entries) transfer.items.add(attachment.file);
			input.files = transfer.files;
		}
		const blocking = this.entries.find((entry) => entry.queued || needsPerson(entry));
		this.setBlockedText(blocking ? (this.config.getBlockedText?.(blocking.attachment) ?? '') : '');
	}

	private setBlockedText(text: string): void {
		if (!this.input || text === this.blockedText) return;
		this.input.setCustomValidity(text);
		this.blockedText = text;
		if (text) warnIfHidden(this.input);
	}

	private holdsFiles(input: HTMLInputElement): boolean {
		const { files } = input;
		return (
			files?.length === this.entries.length &&
			this.entries.every(({ attachment }, index) => attachment.file === files[index])
		);
	}

	/** Hears of an input that takes the place of the one with the files, while there are any. */
	private watchForm(): void {
		if (this.entries.length === 0) {
			this.formChanges?.disconnect();
			this.formChanges = null;
			return;
		}
		if (this.formChanges || !this.input || !this.listeners) return;
		this.formChanges = new MutationObserver(() => {
			const input = this.config.getInput();
			if (input && input !== this.input) this.sync();
		});
		const { form } = this.input;
		this.formChanges.observe(form?.contains(this.input) ? form : this.listeners.root, {
			childList: true,
			subtree: true,
		});
	}

	private notify(): void {
		if (!this.listeners || !this.input) return;
		this.input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
		this.input.dispatchEvent(new Event('change', { bubbles: true }));
	}

	private emitChange(): void {
		this.isProgressPending = false;
		const next = this.attachments;
		const { emitted } = this;
		if (next.length === emitted.length && next.every((attachment, index) => attachment === emitted[index])) return;
		this.emitted = next;
		this.config.onChange(next);
	}

	private emitProgress(): void {
		if (this.isProgressPending) return;
		this.isProgressPending = true;
		queueMicrotask(() => {
			if (this.isProgressPending && this.listeners) this.emitChange();
			this.isProgressPending = false;
		});
	}
}

function warnIfHidden(input: HTMLInputElement): void {
	if (getComputedStyle(input).display !== 'none') return;
	warnOnceInDevelopment('attachments:hidden-input', () => {
		return '[@ecopages/radiant-ui] A file input that holds its form back is not displayed, so the browser cannot say why the form does not send. Hide it visually instead, with a class such as `sr-only`.';
	});
}

function isPending({ attachment, queued }: Entry): boolean {
	return queued && attachment.state === 'waiting';
}

/** Whether the upload goes on only when the person tries again. */
function needsPerson({ attachment: { state } }: Entry): boolean {
	return state === 'error' || state === 'stopped';
}

function isFileInput(target: EventTarget | undefined): boolean {
	return target instanceof HTMLInputElement && target.type === 'file';
}

function clampPercent(percent: number): number {
	return Math.min(100, Math.max(0, percent));
}

function readValue(value: unknown): Partial<Attachment> {
	if (typeof value === 'string' && value !== '') return { state: 'done', value };
	return {
		state: 'error',
		error: new TypeError('The upload of a file has to resolve with a string that is not empty.'),
	};
}

/**
 * Creates an `AttachmentsController` that attaches when `host` connects.
 *
 * @remarks
 * A host that moves in the page disconnects and connects again at once. So a disconnect only takes the listeners off,
 * and the controller is destroyed one task later if the host is not back.
 *
 * @example
 * ```ts
 * // in a RadiantElement subclass
 * const attachments = createAttachmentsController(this, {
 *   getInput: () => this.querySelector('input[type="file"]'),
 *   getDropTarget: () => this,
 *   getUpload: () => this.upload,
 *   getBlockedText: ({ file }) => `${file.name} is not uploaded yet.`,
 *   onChange: () => this.refresh(),
 * });
 * // in its onConnected
 * attachments.sync();
 * ```
 */
export function createAttachmentsController(
	host: ControllerHost,
	config: AttachmentsControllerConfig,
): AttachmentsController {
	const controller = new AttachmentsController(config);
	let isConnected = false;
	host.registerConnectedCallback(() => {
		isConnected = true;
		controller.attach();
	});
	host.registerCleanupCallback(() => {
		isConnected = false;
		controller.pause();
		setTimeout(() => {
			if (!isConnected) controller.destroy();
		}, 0);
	});
	return controller;
}
