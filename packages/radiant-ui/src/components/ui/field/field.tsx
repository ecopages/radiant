import type { JsxCustomElementAttributes } from '@ecopages/jsx';
import { RuiStaticField } from './field-static';
import { RuiField as RuiFieldElement, type RuiFieldProps } from './field.script';

/**
 * Field wrapper. Authors `[data-ref="field"]` (`.rui-field` column) inside `<rui-field>` and passes
 * `rules` / `defaultValue` through property bindings. Not a listed form control; the child is.
 *
 * @cssclass rui-field - Root column; wires the composed control, label, description,
 *   and error into the form-published presentation.
 */
export function RuiField({
	children,
	rules,
	defaultValue,
	defaultValueData,
	...props
}: JsxCustomElementAttributes<RuiFieldElement, RuiFieldProps>) {
	return (
		<RuiFieldElement
			{...props}
			prop:rules={rules}
			prop:defaultValue={defaultValue}
			data={{
				defaultValue:
					defaultValueData ?? (defaultValue !== undefined ? JSON.stringify(defaultValue) : undefined),
			}}
		>
			<RuiStaticField data-ref="field">{children}</RuiStaticField>
		</RuiFieldElement>
	);
}
