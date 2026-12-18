import { RuiCheckboxGroup } from '../checkbox-group/checkbox-group';
import { RuiCombobox } from '../combobox/combobox';
import { RuiListbox } from '../listbox/listbox';
import { RuiRadioGroup } from '../radio-group/radio-group';
import { RuiSelect } from '../select/select';

const options = [
	{ value: 'free', label: 'Free', description: 'One project' },
	{ value: 'pro', label: 'Pro', description: 'Ten projects' },
	{ value: 'team', label: 'Team' },
];

/** The views whose server markup the SSR test writes and the hydration test loads. */
export const describedViews = {
	'radio-group': () => <RuiRadioGroup name="plan" label="Plan" options={options} />,
	'checkbox-group': () => <RuiCheckboxGroup name="plan" label="Plan" options={options} />,
	listbox: () => <RuiListbox label="Plan" options={options} />,
	select: () => <RuiSelect label="Plan" options={options} />,
	combobox: () => <RuiCombobox label="Plan" options={options} />,
};
