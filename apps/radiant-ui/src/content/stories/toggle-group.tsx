import { RuiToggleGroup, RuiToggleGroupItem, type RuiToggleGroupSize } from '@ecopages/radiant-ui/toggle-group';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type ToggleGroupArgs = { size: RuiToggleGroupSize; required: boolean; disabled: boolean };

export const meta = {
	args: { size: 'md', required: true, disabled: false },
	argTypes: {
		size: {
			control: { type: 'select' },
			options: ['sm', 'md'] as const satisfies readonly RuiToggleGroupSize[],
		},
		required: { control: { type: 'boolean' } },
		disabled: { control: { type: 'boolean' } },
	},
	render: (args) => (
		<RuiToggleGroup label="View" value="list" size={args.size} required={args.required} disabled={args.disabled}>
			<RuiToggleGroupItem value="list">List</RuiToggleGroupItem>
			<RuiToggleGroupItem value="board">Board</RuiToggleGroupItem>
			<RuiToggleGroupItem value="calendar">Calendar</RuiToggleGroupItem>
		</RuiToggleGroup>
	),
} satisfies DocsMeta<ToggleGroupArgs>;

type Story = DocsStory<ToggleGroupArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'toggle-group/default' } } });

export const Multiple: Story = docsStory(meta, {
	parameters: { docs: { id: 'toggle-group/multiple' } },
	render: () => (
		<RuiToggleGroup name="days" label="Days" selectionMode="multiple" value={['mon', 'wed']}>
			{['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((day) => (
				<RuiToggleGroupItem value={day.toLowerCase()}>{day}</RuiToggleGroupItem>
			))}
		</RuiToggleGroup>
	),
});
