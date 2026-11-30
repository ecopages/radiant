import { cx } from '@/lib/cx';
import type { RuiIconProps } from './types';

/** Chevron-left indicator for previous-page controls; it points right in a right-to-left layout. */
export function RuiIconChevronLeft({ class: className, size = 'sm', ...props }: RuiIconProps) {
	return (
		<svg
			{...props}
			class={cx('rui-icon rui-icon--directional', size === 'md' && 'rui-icon--md', className)}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<path d="m15 18-6-6 6-6" />
		</svg>
	);
}
