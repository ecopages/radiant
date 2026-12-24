import type { JsxCustomElementAttributes } from '@ecopages/jsx';
import { RuiForm as RuiFormElement, type RuiFormProps } from './form.script';

export type RuiFormViewProps = {
	/** Use `multipart/form-data` with files: without the script a form sends only the names of its files otherwise. */
	enctype?: 'application/x-www-form-urlencoded' | 'multipart/form-data' | 'text/plain';
};

/**
 * Form coordinator view. Stamps `[data-ref="form"]` on the native `<form>` and passes
 * `defaultValues`, `resolver`, and `onSubmit` through property bindings.
 *
 * @cssclass rui-form - Root form surface (`<form noValidate>`).
 */
export function RuiForm({
	children,
	defaultValues,
	defaultValuesData,
	resolver,
	formatError,
	reValidateMode,
	onSubmit,
	action,
	method,
	enctype,
	...props
}: JsxCustomElementAttributes<RuiFormElement, RuiFormProps> & RuiFormViewProps) {
	return (
		<RuiFormElement
			{...props}
			action={action}
			method={method}
			reValidateMode={reValidateMode}
			attr:revalidate-mode={reValidateMode}
			prop:defaultValues={defaultValues}
			prop:resolver={resolver}
			prop:formatError={formatError}
			prop:onSubmit={onSubmit}
			data={{
				defaultValues:
					defaultValuesData ?? (defaultValues !== undefined ? JSON.stringify(defaultValues) : undefined),
			}}
		>
			<form class="rui-form" data-ref="form" noValidate action={action} method={method} enctype={enctype}>
				{children}
			</form>
		</RuiFormElement>
	);
}

export type { RuiFormSubmitDetail, RuiFormInvalidDetail } from './form.script';
