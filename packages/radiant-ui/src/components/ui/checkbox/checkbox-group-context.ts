import { createContext } from '@ecopages/radiant/context';

/** Published by `rui-checkbox-group` during server rendering only; see its `groupProvider`. */
export type CheckboxGroupContextValue = {
	/** The submit name shared by the group and all of its checkboxes. */
	name: string;
	/** Values the group holds, which its checkboxes render as checked. */
	selected: readonly string[];
	/** Whether the group is disabled, which its checkboxes render disabled. */
	disabled: boolean;
};

export const checkboxGroupContext = createContext<CheckboxGroupContextValue>(Symbol.for('rui-checkbox-group-context'));

/**
 * The state a group gives one of its checkboxes, on the server and in the browser. Checked when the group holds its
 * value, disabled when the group is disabled or the checkbox is marked `data-disabled`.
 */
export function groupCheckboxState(
	group: CheckboxGroupContextValue,
	value: string,
	markedDisabled: boolean,
): { name: string; checked: boolean; disabled: boolean } {
	return { name: group.name, checked: group.selected.includes(value), disabled: group.disabled || markedDisabled };
}
