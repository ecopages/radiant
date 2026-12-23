import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiProgress } from './progress';

const meta = {
	title: 'Components/Progress',
	component: RuiProgress,
	parameters: { radiant: { cssImports: ['./progress.css'] } },
	args: { value: 40, label: 'Uploading' },
} satisfies Meta<typeof RuiProgress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Indeterminate: Story = { args: { value: null, label: 'Preparing' } };

export const Circular: Story = { args: { shape: 'circular' } };

export const CircularIndeterminate: Story = { args: { shape: 'circular', value: null, label: 'Preparing' } };

export const Sizes: Story = {
	render: () => (
		<div class="grid gap-stack">
			{(['sm', 'md', 'lg'] as const).map((size) => (
				<div class="flex items-center gap-stack">
					<RuiProgress size={size} value={60} label="Uploading" />
					<RuiProgress size={size} shape="circular" value={60} label="Uploading" />
				</div>
			))}
		</div>
	),
};
