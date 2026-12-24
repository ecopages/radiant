import type { JsxCustomElementAttributes } from '@ecopages/jsx';
import { RuiBreadcrumbNav } from './breadcrumb-parts';
import { RuiBreadcrumb as RuiBreadcrumbElement, type RuiBreadcrumbProps } from './breadcrumb.script';

export type RuiBreadcrumbViewProps = JsxCustomElementAttributes<RuiBreadcrumbElement, RuiBreadcrumbProps>;

/**
 * Landmark wrapper for a breadcrumb trail: a `RuiBreadcrumbNav` inside `<rui-breadcrumb>`.
 *
 * @remarks `separator` sets `--rui-breadcrumb-separator` for empty separators.
 */
export function RuiBreadcrumb({ children, label, separator, ...props }: RuiBreadcrumbViewProps) {
	return (
		<RuiBreadcrumbElement {...props} label={label} separator={separator}>
			<RuiBreadcrumbNav label={label} separator={separator}>
				{children}
			</RuiBreadcrumbNav>
		</RuiBreadcrumbElement>
	);
}
