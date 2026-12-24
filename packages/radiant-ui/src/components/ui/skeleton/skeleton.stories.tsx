import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiSkeleton } from './skeleton';

const meta = {
	title: 'Components/Skeleton',
	component: RuiSkeleton,
	parameters: { radiant: { cssImports: ['./skeleton.css'] } },
	args: { shape: 'text', lines: 3 },
	render: (args) => (
		<div class="max-w-sm">
			<RuiSkeleton {...args} />
		</div>
	),
} satisfies Meta<typeof RuiSkeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Text: Story = {};

export const Block: Story = { args: { shape: 'block', class: 'aspect-video' } };

export const Circle: Story = { args: { shape: 'circle' } };

export const Person: Story = {
	render: () => (
		<div class="flex max-w-sm items-center gap-inline" aria-busy="true">
			<RuiSkeleton shape="circle" />
			<RuiSkeleton lines={2} class="flex-1" />
		</div>
	),
};
