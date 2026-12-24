import { RuiProgress, type RuiProgressShape, type RuiProgressSize } from '@ecopages/radiant-ui/progress';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type ProgressArgs = {
	value: number;
	shape: RuiProgressShape;
	size: RuiProgressSize;
};

export const meta = {
	args: { value: 40, shape: 'linear', size: 'md' },
	argTypes: {
		value: { control: { type: 'number' } },
		shape: {
			control: { type: 'select' },
			options: ['linear', 'circular'] as const satisfies readonly RuiProgressShape[],
		},
		size: {
			control: { type: 'select' },
			options: ['sm', 'md', 'lg'] as const satisfies readonly RuiProgressSize[],
		},
	},
	render: (args) => (
		<div style="inline-size: min(100%, 24rem)">
			<RuiProgress label="Uploading" value={args.value} shape={args.shape} size={args.size} />
		</div>
	),
} satisfies DocsMeta<ProgressArgs>;

type Story = DocsStory<ProgressArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'progress/default' } } });

export const Indeterminate: Story = docsStory(meta, {
	parameters: { docs: { id: 'progress/indeterminate' } },
	render: () => (
		<div style="display: flex; align-items: center; gap: 1.5rem; inline-size: min(100%, 24rem)">
			<RuiProgress label="Preparing" />
			<RuiProgress label="Preparing" shape="circular" />
		</div>
	),
});
