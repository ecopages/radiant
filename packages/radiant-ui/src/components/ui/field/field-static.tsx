import type { JsxElementProps } from '@ecopages/jsx';
import { cx } from '@/lib/cx';

/**
 * The column of a field with no `<rui-field>` around it: a label, a control, a description and an error.
 *
 * @remarks Nothing is wired for you. Give the label `htmlFor`, and the control `aria-describedby` with the ids of the
 * description and the error, and `aria-invalid` when there is an error.
 */
export function RuiStaticField({ class: className, ...props }: JsxElementProps<HTMLDivElement>) {
	return <div {...props} class={cx('rui-field', className)} />;
}
