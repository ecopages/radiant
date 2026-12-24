import type { JsxCustomElementAttributes, JsxElementProps, JsxRenderable } from '@ecopages/jsx';
import { cx } from '@/lib/cx';
import type { NativeButtonProps } from '@/lib/native-element-props';
import { disclosureTriggerClass, disclosureTriggerContent, type DisclosureHeadProps } from './disclosure-parts';
import {
	RuiDisclosureGroup as RuiDisclosureGroupElement,
	type RuiDisclosureGroupProps,
} from './disclosure-group.script';

import { RuiDisclosure as RuiDisclosureElement, type RuiDisclosureProps } from './disclosure.script';

export { RuiDisclosureIcon, type RuiDisclosureIconProps } from './disclosure-parts';

export type RuiDisclosureTriggerProps = NativeButtonProps &
	DisclosureHeadProps & {
		disabled?: boolean;
	};

/**
 * Disclosure trigger button. Stamps `[data-disclosure-trigger]`. Place before `RuiDisclosurePanel`.
 *
 * @cssclass rui-disclosure__trigger - Trigger button; reflects `aria-expanded`.
 * @cssclass rui-disclosure__trigger--icon-end - Layout when `iconPosition="end"`.
 * @cssclass rui-disclosure__label - Trigger text.
 */
export function RuiDisclosureTrigger({
	children,
	class: className,
	disabled,
	icon,
	iconPosition,
	...props
}: RuiDisclosureTriggerProps) {
	return (
		<button
			{...props}
			type="button"
			data-disclosure-trigger
			class={disclosureTriggerClass(iconPosition, className)}
			disabled={disabled}
		>
			{disclosureTriggerContent(children, { icon, iconPosition })}
		</button>
	);
}

export type RuiDisclosurePanelProps = JsxElementProps<HTMLDivElement>;

/**
 * Disclosure panel content. Stamps `[data-disclosure-panel]`. Place after `RuiDisclosureTrigger`.
 *
 * @cssclass rui-disclosure__panel - Panel content region.
 * @cssclass rui-disclosure__panel-inner - Panel padding wrapper (drives the height animation).
 */
export function RuiDisclosurePanel({ children, class: className, ...props }: RuiDisclosurePanelProps) {
	return (
		<div {...props} data-disclosure-panel data-ref="panel" class={cx('rui-disclosure__panel', className)}>
			<div class="rui-disclosure__panel-inner">{children}</div>
		</div>
	);
}

function DisclosureShell({ children }: { children: JsxRenderable }) {
	return (
		<div class="rui-disclosure" data-ref="root">
			{children}
		</div>
	);
}

export type RuiDisclosureViewProps = {
	trigger?: JsxRenderable;
	icon?: JsxRenderable | null;
	iconPosition?: 'start' | 'end';
};

/**
 * Importable JSX helper around `<rui-disclosure>`.
 *
 * Renders a show/hide disclosure region. Pass `trigger` to compose a default trigger
 * and panel, or compose with `RuiDisclosureTrigger` and `RuiDisclosurePanel`.
 *
 * @cssclass rui-disclosure - Root wrapper around trigger and panel regions.
 */
export function RuiDisclosure({
	trigger,
	icon,
	iconPosition,
	children,
	...props
}: JsxCustomElementAttributes<RuiDisclosureElement, RuiDisclosureProps & RuiDisclosureViewProps>) {
	if (trigger != null) {
		return (
			<RuiDisclosureElement {...props}>
				<DisclosureShell>
					<RuiDisclosureTrigger icon={icon} iconPosition={iconPosition}>
						{trigger}
					</RuiDisclosureTrigger>
					{children != null ? <RuiDisclosurePanel>{children}</RuiDisclosurePanel> : null}
				</DisclosureShell>
			</RuiDisclosureElement>
		);
	}

	return (
		<RuiDisclosureElement {...props}>
			<DisclosureShell>{children}</DisclosureShell>
		</RuiDisclosureElement>
	);
}

/**
 * Accordion group wrapper. Expects `rui-disclosure` children; wraps them in
 * `[data-ref="root"]`.
 *
 * @cssclass rui-disclosure-group - Group surface (bordered card around stacked disclosures).
 */
export function RuiDisclosureGroup({
	children,
	...props
}: JsxCustomElementAttributes<RuiDisclosureGroupElement, RuiDisclosureGroupProps>) {
	return (
		<RuiDisclosureGroupElement {...props}>
			<div class="rui-disclosure-group" data-ref="root">
				{children}
			</div>
		</RuiDisclosureGroupElement>
	);
}
