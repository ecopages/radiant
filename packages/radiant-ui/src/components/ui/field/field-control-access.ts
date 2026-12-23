import {
	findFieldControl,
	focusFieldControl,
	readControlDisabled,
	readControlEdited,
	readControlName,
	readControlValidity,
	readControlValue,
	writeControlValue,
} from '@/lib/form/control-protocol';
import type { FormFieldRegistration } from '@/lib/form/types';

/**
 * How the form reaches the control of `field`.
 *
 * @remarks Each call finds the control again, since it can be replaced while the field stays registered.
 */
export function createControlAccess(
	field: HTMLElement,
): Omit<FormFieldRegistration, 'rules' | 'getRules' | 'defaultValue'> {
	function read<T>(from: (control: HTMLElement) => T, none: T): T {
		const control = findFieldControl(field);
		return control ? from(control) : none;
	}
	return {
		element: field,
		getName: () => readControlName(findFieldControl(field)),
		getValue: () => read(readControlValue, undefined),
		getDisabled: () => read(readControlDisabled, false),
		getValidity: () => read(readControlValidity, null),
		getEdited: () => read(readControlEdited, false),
		focus: () => read(focusFieldControl, undefined),
		setValue: (value) => read((control) => writeControlValue(control, value), undefined),
	};
}
