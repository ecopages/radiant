import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiToggleGroup, RuiToggleGroupItem } from './toggle-group';
import { RuiToggleGroup as RuiToggleGroupElement } from './toggle-group.script';

const meta = {
	title: 'Components/Toggle Group',
	component: RuiToggleGroup,
	parameters: { radiant: { element: RuiToggleGroupElement, cssImports: ['./toggle-group.css'] } },
	args: {
		name: 'view',
		label: 'View',
		value: 'list',
		children: ['List', 'Board', 'Calendar'].map((view) => (
			<RuiToggleGroupItem value={view.toLowerCase()}>{view}</RuiToggleGroupItem>
		)),
	},
} satisfies Meta<typeof RuiToggleGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Required: Story = { args: { required: true } };

export const Multiple: Story = {
	args: {
		name: 'days',
		label: 'Days',
		selectionMode: 'multiple',
		value: ['mon', 'wed'],
		children: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((day) => (
			<RuiToggleGroupItem value={day.toLowerCase()} disabled={day === 'Fri'}>
				{day}
			</RuiToggleGroupItem>
		)),
	},
};

export const Small: Story = { args: { size: 'sm' } };

export const Disabled: Story = { args: { disabled: true } };
