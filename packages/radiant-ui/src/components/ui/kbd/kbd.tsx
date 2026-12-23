import type { JsxElementProps } from '@ecopages/jsx';
import { cx } from '@/lib/cx';

export type RuiKbdProps = JsxElementProps<HTMLElement>;

/**
 * One key of the keyboard.
 *
 * @cssclass rui-kbd - Key cap.
 */
export function RuiKbd({ children, class: className, ...props }: RuiKbdProps) {
	return (
		<kbd {...props} class={cx('rui-kbd', className)}>
			{children}
		</kbd>
	);
}

/**
 * Keys pressed together, such as Ctrl and K. Give each key its own `RuiKbd`.
 *
 * @cssclass rui-kbd-group - Row of keys.
 */
export function RuiKbdGroup({ children, class: className, ...props }: RuiKbdProps) {
	return (
		<kbd {...props} class={cx('rui-kbd-group', className)}>
			{children}
		</kbd>
	);
}
