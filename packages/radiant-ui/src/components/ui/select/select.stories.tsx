import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { isStaticSsrPreview } from '@/lib/storybook-ssr';
import { RuiIconCheck, RuiIconChevronDown, RuiIconX } from '@/lib/icons';
import { withStylesheets } from '@sb/with-stylesheets';
import autocompleteCss from '../autocomplete/autocomplete.css?url';
import { RuiAutocomplete, RuiAutocompleteCollection, RuiAutocompleteEmpty } from '../autocomplete';
import { RuiField, RuiFieldDescription, RuiFieldError } from '../field';
import { RuiLabel } from '../label';
import { RuiTagGroup, RuiTagList } from '../tag-group';
import tagGroupCss from '../tag-group/tag-group.css?url';
import { RuiListbox, RuiListboxOption, RuiListboxOptionIndicator } from '../listbox';
import {
	RuiSelect,
	RuiSelectClear,
	RuiSelectControl,
	RuiSelectListbox,
	RuiSelectSearch,
	RuiSelectToggle,
	RuiSelectTrigger,
	RuiSelectValue,
} from './select';
import { RuiSelect as RuiSelectElement } from './select.script';

const ANIMAL_OPTIONS = [
	{ value: 'aardvark', label: 'Aardvark' },
	{ value: 'cat', label: 'Cat' },
	{ value: 'dog', label: 'Dog' },
	{ value: 'kangaroo', label: 'Kangaroo' },
	{ value: 'panda', label: 'Panda' },
	{ value: 'snake', label: 'Snake' },
];

const meta = {
	title: 'Components/Select',
	component: RuiSelect,
	parameters: {
		radiant: {
			element: RuiSelectElement,
			cssImports: [
				'../../../styles/primitives.css',
				'../listbox/listbox.css',
				'../label/label.css',
				'../tag-group/tag-group.css',
				'./select.css',
				'../field/field.css',
			],
		},
	},
	args: {
		placeholder: 'Select an animal',
		options: ANIMAL_OPTIONS,
	},
	render: (args) => (
		<div class="flex flex-col gap-2">
			<RuiLabel>Animal</RuiLabel>
			<RuiSelect {...args} />
		</div>
	),
} satisfies Meta<typeof RuiSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

const getTrigger = (canvasElement: HTMLElement) =>
	canvasElement.querySelector('[data-select-trigger]') as HTMLButtonElement;
const getListbox = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-select-listbox]') as HTMLElement;
const getSearchInput = (canvasElement: HTMLElement) =>
	canvasElement.querySelector('[data-autocomplete-input]') as HTMLInputElement;
const getOptions = (canvasElement: HTMLElement) =>
	Array.from(canvasElement.querySelectorAll('[data-select-listbox] [role="option"]')) as HTMLElement[];
const getVisibleOptions = (canvasElement: HTMLElement) => getOptions(canvasElement).filter((option) => !option.hidden);
const getValue = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-select-value]') as HTMLElement;

export const TriggerKindFocus: Story = {
	args: {
		triggerKind: 'focus',
	},
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement) || !getTrigger(canvasElement)) return;

		const trigger = getTrigger(canvasElement);
		const options = getOptions(canvasElement);

		await step('focus opens the listbox without moving visual focus into it', async () => {
			trigger.focus();
			await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
			await expect(trigger).not.toHaveAttribute('aria-activedescendant');
		});

		await step('ArrowDown jumps visual focus onto the first option', async () => {
			await userEvent.keyboard('{ArrowDown}');
			await expect(trigger).toHaveAttribute('aria-activedescendant', options[0].id);
			await expect(options[0]).toHaveAttribute('data-active');
		});
	},
};

export const TriggerKindManual: Story = {
	args: {
		triggerKind: 'manual',
	},
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement) || !getTrigger(canvasElement)) return;

		const trigger = getTrigger(canvasElement);

		await step('focus alone does not open the listbox', async () => {
			trigger.focus();
			await expect(trigger).toHaveAttribute('aria-expanded', 'false');
		});
	},
};

export const FocusAppearance: Story = {
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement) || !getTrigger(canvasElement)) return;

		const trigger = getTrigger(canvasElement);

		await step('shows one focus indicator around the select control', async () => {
			await userEvent.tab();
			await expect(trigger).toHaveFocus();
			expect(getComputedStyle(trigger).outlineStyle).toBe('none');
			expect(getComputedStyle(trigger.parentElement as HTMLElement).boxShadow).not.toBe('none');
		});
	},
};

export const Default: Story = {
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement) || !getTrigger(canvasElement)) return;

		const trigger = getTrigger(canvasElement);
		const options = getOptions(canvasElement);
		const listbox = getListbox(canvasElement);

		await step('click opens the listbox', async () => {
			await userEvent.click(trigger);
			await expect(trigger).toHaveAttribute('aria-expanded', 'true');
			await expect(listbox).not.toHaveAttribute('hidden');
		});

		await step('selecting an option updates the value and closes', async () => {
			await userEvent.click(options[1]);
			await expect(getValue(canvasElement)).toHaveTextContent('Cat');
			await expect(canvasElement.querySelector('rui-select')).toHaveAttribute('value', 'cat');
			await expect(trigger).toHaveAttribute('aria-expanded', 'false');
		});
	},
};

export const Clearable: Story = {
	render: () => (
		<div class="flex flex-col gap-2">
			<RuiLabel>Animal</RuiLabel>
			<RuiSelect value="cat" placeholder="Select an animal">
				<RuiSelectControl>
					<RuiSelectTrigger>
						<RuiSelectValue />
					</RuiSelectTrigger>
					<RuiSelectClear aria-label="Clear animal selection">
						<RuiIconX data-custom-clear-icon />
					</RuiSelectClear>
					<RuiSelectToggle>
						<RuiIconChevronDown data-custom-toggle-icon />
					</RuiSelectToggle>
				</RuiSelectControl>
				<RuiSelectListbox>
					<RuiListbox embedded>
						<RuiListboxOption value="cat">
							Cat
							<RuiListboxOptionIndicator>
								<RuiIconCheck data-custom-selected-icon />
							</RuiListboxOptionIndicator>
						</RuiListboxOption>
						<RuiListboxOption value="dog">
							Dog
							<RuiListboxOptionIndicator>
								<RuiIconCheck data-custom-selected-icon />
							</RuiListboxOptionIndicator>
						</RuiListboxOption>
					</RuiListbox>
				</RuiSelectListbox>
			</RuiSelect>
		</div>
	),
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement) || !getTrigger(canvasElement)) return;

		const trigger = getTrigger(canvasElement);
		const clear = canvasElement.querySelector('[data-select-clear]') as HTMLButtonElement;
		const select = canvasElement.querySelector('rui-select') as HTMLElement;

		await step('shows the custom clear icon for an existing selection', async () => {
			await expect(getValue(canvasElement)).toHaveTextContent('Cat');
			await expect(clear).not.toHaveAttribute('hidden');
			await expect(clear.querySelector('[data-custom-clear-icon]')).toBeTruthy();
			await expect(canvasElement.querySelector('[data-custom-toggle-icon]')).toBeTruthy();
			await expect(canvasElement.querySelector('[data-custom-selected-icon]')).toBeTruthy();
		});

		await step('clears selection and restores focus to the trigger', async () => {
			await userEvent.click(clear);
			await expect(select).not.toHaveAttribute('value');
			await expect(getValue(canvasElement)).toHaveTextContent('Select an animal');
			await expect(clear).toHaveAttribute('hidden');
			await expect(trigger).toHaveFocus();
		});
	},
};

export const ClearVisibility: Story = {
	parameters: {
		docs: {
			description: {
				story: 'The clear button is transparent at rest. Hover the control or move focus into it to show it; on a device that cannot hover it is always shown.',
			},
		},
	},
	render: () => (
		<div class="flex flex-col gap-2">
			<RuiLabel>Animal</RuiLabel>
			<RuiSelect value="cat" placeholder="Select an animal">
				<RuiSelectControl>
					<RuiSelectTrigger>
						<RuiSelectValue />
					</RuiSelectTrigger>
					<RuiSelectClear aria-label="Clear animal selection" />
					<RuiSelectToggle />
				</RuiSelectControl>
				<RuiSelectListbox>
					<RuiListbox embedded>
						<RuiListboxOption value="cat">Cat</RuiListboxOption>
						<RuiListboxOption value="dog">Dog</RuiListboxOption>
					</RuiListbox>
				</RuiSelectListbox>
			</RuiSelect>
		</div>
	),
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement) || !getTrigger(canvasElement)) return;

		const clear = canvasElement.querySelector('[data-select-clear]') as HTMLButtonElement;
		const trigger = getTrigger(canvasElement);
		const opacity = () => getComputedStyle(clear).opacity;
		const resting = matchMedia('(hover: none), (any-pointer: coarse)').matches ? '1' : '0';

		await step('rests transparent but stays focusable', async () => {
			await waitFor(() => expect(opacity()).toBe(resting));
			await expect(clear).not.toHaveAttribute('hidden');
			await expect(clear).toHaveAttribute('aria-label', 'Clear animal selection');
		});

		await step('shows while focus is inside the control and on the button itself', async () => {
			trigger.focus();
			await waitFor(() => expect(opacity()).toBe('1'));
			await userEvent.tab();
			await expect(clear).toHaveFocus();
			await expect(opacity()).toBe('1');
		});
	},
};

export const Keyboard: Story = {
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement) || !getTrigger(canvasElement)) return;

		const trigger = getTrigger(canvasElement);
		const options = getOptions(canvasElement);

		await step('ArrowDown opens and highlights the first option', async () => {
			trigger.focus();
			await userEvent.keyboard('{ArrowDown}');
			await expect(trigger).toHaveAttribute('aria-expanded', 'true');
			await expect(trigger).toHaveAttribute('aria-activedescendant', options[0].id);
		});

		await step('Enter selects the active option', async () => {
			await userEvent.keyboard('{Enter}');
			await expect(getValue(canvasElement)).toHaveTextContent('Aardvark');
			await expect(trigger).toHaveAttribute('aria-expanded', 'false');
		});
	},
};

export const Multiple: Story = {
	args: {
		selectionMode: 'multiple',
		placeholder: 'Select animals',
	},
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement) || !getTrigger(canvasElement)) return;

		const trigger = getTrigger(canvasElement);
		const options = getOptions(canvasElement);

		await step('selecting multiple options keeps the popup open', async () => {
			await userEvent.click(trigger);
			await userEvent.click(options[0]);
			await userEvent.click(options[2]);
			await expect(trigger).toHaveAttribute('aria-expanded', 'true');
			await expect(canvasElement.querySelector('rui-select')).toHaveAttribute('value', 'aardvark,dog');
			await expect(options[0]).toHaveAttribute('aria-selected', 'true');
			await expect(options[2]).toHaveAttribute('aria-selected', 'true');
			await expect(options[0].querySelector('[data-listbox-option-indicator]')).toBeTruthy();
		});
	},
};

export const WithAutocomplete: Story = {
	decorators: [withStylesheets([autocompleteCss])],
	render: () => (
		<div class="flex flex-col gap-2">
			<RuiLabel>Category</RuiLabel>
			<RuiSelect placeholder="Select a category">
				<RuiSelectControl>
					<RuiSelectTrigger>
						<RuiSelectValue />
					</RuiSelectTrigger>
					<RuiSelectClear aria-label="Clear category selection" />
					<RuiSelectToggle />
				</RuiSelectControl>
				<RuiSelectListbox>
					<RuiAutocomplete>
						<RuiSelectSearch aria-label="Search categories" placeholder="Search categories" />
						<RuiAutocompleteCollection>
							<RuiListbox embedded>
								<RuiListboxOption value="news">News</RuiListboxOption>
								<RuiListboxOption value="travel">Travel</RuiListboxOption>
								<RuiListboxOption value="shopping">Shopping</RuiListboxOption>
								<RuiListboxOption value="business">Business</RuiListboxOption>
								<RuiListboxOption value="food">Food</RuiListboxOption>
							</RuiListbox>
							<RuiAutocompleteEmpty>No results.</RuiAutocompleteEmpty>
						</RuiAutocompleteCollection>
					</RuiAutocomplete>
				</RuiSelectListbox>
			</RuiSelect>
		</div>
	),
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement) || !getTrigger(canvasElement)) return;

		const trigger = getTrigger(canvasElement);
		const search = getSearchInput(canvasElement);
		const select = canvasElement.querySelector('rui-select') as HTMLElement;

		await step('opening focuses the search input', async () => {
			await userEvent.click(trigger);
			await expect(trigger).toHaveAttribute('aria-expanded', 'true');
			await expect(search).toHaveFocus();
			await expect(search).toHaveAttribute('role', 'combobox');
			await expect(search).toHaveAttribute('aria-expanded', 'true');
		});

		await step('typing filters options', async () => {
			await userEvent.type(search, 'foo');
			const visible = getVisibleOptions(canvasElement);
			await expect(visible).toHaveLength(1);
			await expect(visible[0]).toHaveTextContent('Food');
		});

		await step('ArrowDown highlights the first visible option', async () => {
			await userEvent.keyboard('{ArrowDown}');
			const visible = getVisibleOptions(canvasElement);
			await expect(visible[0]).toHaveAttribute('data-active', 'true');
			await expect(search).toHaveAttribute('aria-activedescendant', visible[0].id);
		});

		await step('Enter selects the active option and closes', async () => {
			await userEvent.keyboard('{Enter}');
			await expect(getValue(canvasElement)).toHaveTextContent('Food');
			await expect(select).toHaveAttribute('value', 'food');
			await expect(trigger).toHaveAttribute('aria-expanded', 'false');
			await expect(search).not.toHaveAttribute('aria-activedescendant');
		});

		await step('Escape closes without changing the selection', async () => {
			await userEvent.click(trigger);
			await userEvent.type(search, 'tra');
			const visible = getVisibleOptions(canvasElement);
			await expect(visible).toHaveLength(1);
			await expect(visible[0]).toHaveTextContent('Travel');
			await userEvent.keyboard('{ArrowDown}');
			await expect(visible[0]).toHaveAttribute('data-active', 'true');
			await userEvent.keyboard('{Escape}');
			await expect(trigger).toHaveAttribute('aria-expanded', 'false');
			await expect(trigger).toHaveFocus();
			await expect(select).toHaveAttribute('value', 'food');
			await expect(getValue(canvasElement)).toHaveTextContent('Food');
		});

		await step('clear removes the selection and restores the placeholder', async () => {
			const clear = canvasElement.querySelector('[data-select-clear]') as HTMLButtonElement;
			await expect(clear).not.toHaveAttribute('hidden');
			await userEvent.click(clear);
			await expect(select).not.toHaveAttribute('value');
			await expect(getValue(canvasElement)).toHaveTextContent('Select a category');
			await expect(clear).toHaveAttribute('hidden');
			await expect(trigger).toHaveFocus();
		});
	},
};

export const WithTagGroup: Story = {
	decorators: [withStylesheets([autocompleteCss, tagGroupCss])],
	render: () => (
		<div class="flex flex-col gap-2">
			<RuiLabel>States</RuiLabel>
			<RuiSelect selectionMode="multiple" placeholder="Select states">
				<RuiSelectControl>
					<RuiSelectTrigger>
						<RuiSelectValue>
							<RuiTagGroup embedded label="Selected states">
								<RuiTagList />
							</RuiTagGroup>
						</RuiSelectValue>
					</RuiSelectTrigger>
					<RuiSelectToggle />
				</RuiSelectControl>
				<RuiSelectListbox>
					<RuiAutocomplete>
						<RuiSelectSearch aria-label="Search states" placeholder="Search states" />
						<RuiAutocompleteCollection>
							<RuiListbox embedded>
								<RuiListboxOption value="ca">California</RuiListboxOption>
								<RuiListboxOption value="ny">New York</RuiListboxOption>
								<RuiListboxOption value="tx">Texas</RuiListboxOption>
								<RuiListboxOption value="wa">Washington</RuiListboxOption>
							</RuiListbox>
							<RuiAutocompleteEmpty>No results.</RuiAutocompleteEmpty>
						</RuiAutocompleteCollection>
					</RuiAutocomplete>
				</RuiSelectListbox>
			</RuiSelect>
		</div>
	),
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement) || !getTrigger(canvasElement)) return;

		const trigger = getTrigger(canvasElement);
		const search = getSearchInput(canvasElement);
		const select = canvasElement.querySelector('rui-select') as HTMLElement;
		const getTags = () =>
			Array.from(canvasElement.querySelectorAll('[data-select-value] [data-tag]')) as HTMLElement[];
		const getVisibleTags = () => getTags().filter((tag) => !tag.hidden);

		await step('selecting options from the listbox adds tags', async () => {
			await userEvent.click(trigger);
			const options = getOptions(canvasElement);
			await userEvent.click(options[0]);
			await userEvent.click(options[2]);
			await expect(select).toHaveAttribute('value', 'ca,tx');
			await waitFor(() => expect(getVisibleTags()).toHaveLength(2), { timeout: 5000 });
			await expect(getVisibleTags()[0]).toHaveTextContent('California');
			await expect(getVisibleTags()[1]).toHaveTextContent('Texas');
			await expect(trigger).toHaveAttribute('aria-expanded', 'true');
		});

		await step('removing a tag updates the select value', async () => {
			const californiaTag = getVisibleTags().find((tag) => tag.getAttribute('data-value') === 'ca');
			const remove = californiaTag?.querySelector('[data-tag-remove]') as HTMLButtonElement;
			await userEvent.click(remove);
			await expect(select).toHaveAttribute('value', 'tx');
			await expect(getVisibleTags()).toHaveLength(1);
			await expect(getVisibleTags()[0]).toHaveAttribute('data-value', 'tx');
		});

		await step('keyboard selection adds another tag', async () => {
			await userEvent.click(trigger);
			await expect(trigger).toHaveAttribute('aria-expanded', 'true');
			search.focus();
			await userEvent.clear(search);
			await userEvent.type(search, 'wash');
			const visible = getVisibleOptions(canvasElement);
			await expect(visible).toHaveLength(1);
			await userEvent.keyboard('{ArrowDown}');
			await userEvent.keyboard('{Enter}');
			await expect(select).toHaveAttribute('value', 'tx,wa');
			await expect(getVisibleTags()).toHaveLength(2);
			await expect(getVisibleTags().some((tag) => tag.getAttribute('data-value') === 'wa')).toBe(true);
		});
	},
};

export const AsField: Story = {
	render: () => (
		<RuiField rules={{ required: 'Choose an animal' }}>
			<RuiLabel>Animal</RuiLabel>
			<RuiSelect name="animal" placeholder="Select an animal" options={ANIMAL_OPTIONS} />
			<RuiFieldDescription>Used for your profile.</RuiFieldDescription>
			<RuiFieldError />
		</RuiField>
	),
};

export const Described: Story = {
	args: {
		placeholder: 'Choose a plan',
		options: [
			{ value: 'free', label: 'Free', description: 'One project, community support.' },
			{ value: 'pro', label: 'Pro', description: 'Unlimited projects and email support.' },
		],
	},
	render: (args) => (
		<div class="flex flex-col gap-2">
			<RuiLabel>Plan</RuiLabel>
			<RuiSelect {...args} />
		</div>
	),
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement) || !getTrigger(canvasElement)) return;

		await step('the trigger shows only the label of the picked option', async () => {
			await userEvent.click(getTrigger(canvasElement));
			const [free] = getOptions(canvasElement);
			await expect(free).toHaveAccessibleName('Free');
			await expect(free).toHaveAccessibleDescription('One project, community support.');
			await userEvent.click(free);
			await expect(getValue(canvasElement)).toHaveTextContent(/^Free$/);
		});
	},
};
