import { RuiSkeleton, type RuiSkeletonShape } from '@ecopages/radiant-ui/skeleton';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type SkeletonArgs = {
	shape: RuiSkeletonShape;
	lines: number;
};

export const meta = {
	args: { shape: 'text', lines: 3 },
	argTypes: {
		shape: {
			control: { type: 'select' },
			options: ['text', 'block', 'circle'] as const satisfies readonly RuiSkeletonShape[],
		},
		lines: { control: { type: 'number' } },
	},
	render: (args) => (
		<div style="inline-size: min(100%, 24rem)">
			<RuiSkeleton shape={args.shape} lines={args.lines} />
		</div>
	),
} satisfies DocsMeta<SkeletonArgs>;

type Story = DocsStory<SkeletonArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'skeleton/default' } } });

export const Person: Story = docsStory(meta, {
	parameters: { docs: { id: 'skeleton/person' } },
	render: () => (
		<div aria-busy="true" style="display: flex; align-items: center; gap: 0.75rem; inline-size: min(100%, 20rem)">
			<RuiSkeleton shape="circle" />
			<RuiSkeleton lines={2} style="flex: 1" />
		</div>
	),
});
