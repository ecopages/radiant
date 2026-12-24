import type { JsxCustomElementAttributes } from '@ecopages/jsx';
import { cx } from '@/lib/cx';
import { RuiFileUpload as RuiFileUploadElement, type RuiFileUploadProps } from './file-upload.script';

/**
 * File upload view: a drop area around the native input, the list of files, and a message line.
 *
 * @remarks
 * Children are what the drop area says, such as "Drop files here, or browse". They sit in a `<label>`, so they name the
 * input, together with the label of a `RuiField` around it.
 *
 * @cssclass rui-file-upload - Column of drop area, message and list.
 * @cssclass rui-file-upload__dropzone - Drop area; `data-dragging` while files are over it.
 * @cssclass rui-file-upload__input - Native file input, invisible over the whole drop area.
 * @cssclass rui-file-upload__message - Refused files.
 * @cssclass rui-file-upload__list - List of files.
 */
export function RuiFileUpload({
	children,
	name,
	multiple,
	accept,
	required,
	disabled,
	upload,
	uploadTexts,
	class: className,
	...props
}: JsxCustomElementAttributes<RuiFileUploadElement, RuiFileUploadProps>) {
	return (
		<RuiFileUploadElement
			{...props}
			name={name}
			multiple={multiple}
			accept={accept}
			required={required}
			disabled={disabled}
			prop:upload={upload}
			prop:uploadTexts={uploadTexts}
			class={cx('rui-file-upload', className)}
		>
			<label class="rui-file-upload__dropzone" data-ref="dropzone">
				<input
					type="file"
					class="rui-file-upload__input"
					data-ref="input"
					data-rui-control
					name={name || undefined}
					multiple={multiple}
					accept={accept || undefined}
					required={required}
					disabled={disabled}
				/>
				{children}
			</label>
			<p class="rui-file-upload__message" data-ref="message" role="status" />
			<ul class="rui-file-upload__list" data-ref="list" role="list" hidden />
		</RuiFileUploadElement>
	);
}
