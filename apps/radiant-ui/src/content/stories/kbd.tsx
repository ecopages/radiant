import { RuiKbd, RuiKbdGroup } from '@ecopages/radiant-ui/kbd';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type KbdArgs = { children: string };

export const meta = {
	args: { children: 'Esc' },
	argTypes: { children: { control: { type: 'text' } } },
	render: (args) => <RuiKbd>{args.children}</RuiKbd>,
} satisfies DocsMeta<KbdArgs>;

type Story = DocsStory<KbdArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'kbd/default' } } });

export const Combination: Story = docsStory(meta, {
	parameters: { docs: { id: 'kbd/combination' } },
	render: () => (
		<RuiKbdGroup>
			<RuiKbd>Ctrl</RuiKbd>
			<RuiKbd>K</RuiKbd>
		</RuiKbdGroup>
	),
});
