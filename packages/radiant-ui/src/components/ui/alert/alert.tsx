import type { JsxElementProps } from '@ecopages/jsx';
import { cx } from '@/lib/cx';
import { RuiAlertSurface } from './alert-parts';
import { type RuiAlertProps, RuiAlert as RuiAlertElement } from './alert.script';

export type RuiAlertComponentProps = JsxElementProps<HTMLDivElement> & RuiAlertProps;

/**
 * Status alert with optional dismiss control. Stamps `<rui-alert>` and the inner
 * `role="alert"` surface; appends `[data-alert-close]` when `dismissible`.
 *
 * @remarks
 * Variant tones map to semantic theme roles (`info`, `success`, `warning`, `error`)
 * via `.rui-alert--*` — not palette steps. See `alert.css` and DESIGN.md status roles.
 *
 * @cssclass rui-alert - Root surface (`role="alert"`).
 * @cssclass rui-alert--info - Info tone (default).
 * @cssclass rui-alert--success - Success tone.
 * @cssclass rui-alert--warning - Warning tone.
 * @cssclass rui-alert--error - Error tone.
 * @cssclass rui-alert--inline - Compact row layout (icon + text).
 * @cssclass rui-alert--banner - Full-width advisory with left accent rail.
 * @cssclass rui-alert--dismissible - Layout adjustments for the dismiss control.
 * @cssclass rui-alert__close - Dismiss button when `dismissible` is set.
 */
export function RuiAlert({
	children,
	variant = 'info',
	layout = 'inline',
	dismissible = false,
	closeLabel = 'Dismiss',
	class: className,
	slot,
	...props
}: RuiAlertComponentProps) {
	return (
		<RuiAlertElement
			slot={slot}
			variant={variant}
			layout={layout}
			dismissible={dismissible}
			close-label={closeLabel}
		>
			<RuiAlertSurface
				{...props}
				variant={variant}
				layout={layout}
				class={cx(dismissible && 'rui-alert--dismissible', className)}
				role="alert"
			>
				{children}
				{dismissible ? (
					<button
						type="button"
						class="rui-alert__close"
						data-alert-close
						aria-label={closeLabel || 'Dismiss'}
					>
						<svg
							xmlns="http://www.w3.org/2000/svg"
							width="16"
							height="16"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"
						>
							<path d="M18 6 6 18" />
							<path d="m6 6 12 12" />
						</svg>
					</button>
				) : null}
			</RuiAlertSurface>
		</RuiAlertElement>
	);
}
