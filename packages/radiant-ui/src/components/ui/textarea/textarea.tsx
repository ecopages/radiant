import { cx } from '@/lib/cx';
import type { NativeTextareaProps } from '@/lib/native-element-props';
import { RUI_CONTROL_ATTR } from '@/lib/form/control-protocol';

export type RuiTextareaProps = NativeTextareaProps & {
	value?: string;
	placeholder?: string;
	disabled?: boolean;
	name?: string;
	rows?: number;
};

/**
 * Presentational wrapper around a native `<textarea>`.
 *
 * No custom element — Field owns labeling, `aria-*`, and validation wiring.
 * Marked with `data-rui-control` so `<rui-field>` can discover it.
 * Native `<textarea>` attributes (`required`, `maxlength`, `autocomplete`, …) are part of the props type.
 *
 * @remarks
 * The authored value seeds the native control before hydration. A changed value also updates it in the browser.
 * Padding and type use the same `--space-control-*` / `--text-control` tokens as
 * `RuiInput`. Initial height comes from `rows`; invalid state keys off `aria-invalid`.
 *
 * @cssclass rui-textarea - Bordered, resizable multi-line input.
 */
export function RuiTextarea(props: RuiTextareaProps) {
	const { class: className, rows = 3, value, children, ...host } = props;
	const content = value ?? children;

	return (
		<textarea
			{...host}
			rows={rows}
			{...{ [RUI_CONTROL_ATTR]: '' }}
			data-rui-control-type="text"
			class={cx('rui-textarea', className)}
			{...(content === undefined ? {} : { children: content })}
		/>
	);
}
