import type { JsxElementProps } from '@ecopages/jsx';
import { cx } from '@/lib/cx';

/**
 * Visual tone of a `RuiBadge`.
 *
 * @remarks `info`, `success` and `warning` use the same status container roles as `RuiAlert`, so a badge and an
 * alert of one status share a color in every theme and color scheme. There is no `error` tone: use `destructive`.
 */
export type RuiBadgeVariant = 'filled' | 'outline' | 'destructive' | 'ghost' | 'muted' | 'info' | 'success' | 'warning';

export type RuiBadgeProps = JsxElementProps<HTMLSpanElement> & {
	/** Visual tone. Default: `filled`. */
	variant?: RuiBadgeVariant;
};

/**
 * Compact status or count label.
 *
 * @remarks For category chips and filter entities use `RuiChip` instead.
 *
 * @cssclass rui-badge - Badge root.
 * @cssclass rui-badge--filled - Primary emphasis on `primary-container`.
 * @cssclass rui-badge--outline - Bordered badge on `background`.
 * @cssclass rui-badge--destructive - Error emphasis.
 * @cssclass rui-badge--ghost - Subtle text-only badge.
 * @cssclass rui-badge--muted - Muted surface badge.
 * @cssclass rui-badge--info - Informational status on `info-container`.
 * @cssclass rui-badge--success - Success status on `success-container`.
 * @cssclass rui-badge--warning - Warning status on `warning-container`.
 */
export function RuiBadge({ children, variant = 'filled', class: className, ...props }: RuiBadgeProps) {
	return (
		<span {...props} class={cx('rui-badge', `rui-badge--${variant}`, className)}>
			{children}
		</span>
	);
}
