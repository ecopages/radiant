import { RuiIconX } from '@/lib/icons';
import { RuiProgress } from '../progress/progress';
import { formatRemoveLabel } from '../shared/remove-label';

export type FileUploadItem = { name: string; size: string; progress?: number | null; error?: string };

export type FileUploadItemsProps = {
	files: readonly FileUploadItem[];
	removeLabel: string;
	disabled: boolean;
};

/**
 * The list items the host renders, one per file.
 *
 * @cssclass rui-file-upload__item - One file; `data-error` when its upload failed.
 * @cssclass rui-file-upload__name - File name.
 * @cssclass rui-file-upload__size - File size.
 * @cssclass rui-file-upload__error - Why the upload failed.
 * @cssclass rui-file-upload__remove - Remove button.
 */
export function FileUploadItems({ files, removeLabel, disabled }: FileUploadItemsProps) {
	return files.map((file, index) => (
		<li class="rui-file-upload__item" data-error={file.error ? '' : undefined}>
			<span class="rui-file-upload__name">{file.name}</span>
			<span class="rui-file-upload__size">{file.size}</span>
			<button
				type="button"
				class="rui-file-upload__remove"
				data-file-remove={String(index)}
				aria-label={formatRemoveLabel(removeLabel, file.name)}
				disabled={disabled}
			>
				<RuiIconX />
			</button>
			{file.error ? <span class="rui-file-upload__error">{file.error}</span> : null}
			{file.progress !== undefined && !file.error ? (
				<RuiProgress size="sm" value={file.progress} label={file.name} class="rui-file-upload__progress" />
			) : null}
		</li>
	));
}
