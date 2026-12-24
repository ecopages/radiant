import { cx } from '@/lib/cx';
import type { RuiIconProps } from './types';

/** Stop indicator. */
export function RuiIconStop({ class: className, size = 'sm', ...props }: RuiIconProps) {
	return (
		<svg
			{...props}
			class={cx('rui-icon', size === 'md' && 'rui-icon--md', className)}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" />
		</svg>
	);
}
