import { RuiScrollArea } from '@ecopages/radiant-ui/scroll-area';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type ScrollAreaArgs = { label: string };

const changes = Array.from({ length: 20 }, (_, index) => `Change ${index + 1}`);

export const meta = {
	args: { label: 'Release notes' },
	argTypes: { label: { control: { type: 'text' } } },
	render: (args) => (
		<RuiScrollArea label={args.label} style="block-size: 14rem; inline-size: min(100%, 24rem)">
			{changes.map((change) => (
				<p style="margin: 0; padding-block: 0.5rem">{change}</p>
			))}
		</RuiScrollArea>
	),
} satisfies DocsMeta<ScrollAreaArgs>;

type Story = DocsStory<ScrollAreaArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'scroll-area/default' } } });

export const Horizontal: Story = docsStory(meta, {
	parameters: { docs: { id: 'scroll-area/horizontal' } },
	render: () => (
		<RuiScrollArea label="Changes" orientation="horizontal" style="inline-size: min(100%, 24rem)">
			<div style="display: flex; gap: var(--space-3)">
				{changes.map((change) => (
					<div style="flex: none; padding: 2rem 1.5rem; background: var(--surface-container-low)">
						{change}
					</div>
				))}
			</div>
		</RuiScrollArea>
	),
});
