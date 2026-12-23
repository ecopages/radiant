import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiScrollArea } from './scroll-area';

const meta = {
	title: 'Components/Scroll Area',
	component: RuiScrollArea,
	parameters: { radiant: { cssImports: ['./scroll-area.css'] } },
	args: { label: 'Changes' },
} satisfies Meta<typeof RuiScrollArea>;

export default meta;
type Story = StoryObj<typeof meta>;

const lines = Array.from({ length: 24 }, (_, index) => `Change ${index + 1}`);

export const Default: Story = {
	render: (args) => (
		<RuiScrollArea {...args} class="h-56 max-w-sm">
			{lines.map((line) => (
				<p class="m-0 py-2">{line}</p>
			))}
		</RuiScrollArea>
	),
};

export const Horizontal: Story = {
	render: (args) => (
		<RuiScrollArea {...args} orientation="horizontal" class="max-w-sm">
			<div class="flex gap-stack">
				{lines.map((line) => (
					<div class="shrink-0 rounded-container bg-surface-container-low px-6 py-8">{line}</div>
				))}
			</div>
		</RuiScrollArea>
	),
};
