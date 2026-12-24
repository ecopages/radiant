import { RuiButton } from '@ecopages/radiant-ui/button';
import {
	RuiEmptyState,
	RuiEmptyStateActions,
	RuiEmptyStateDescription,
	RuiEmptyStateMedia,
	RuiEmptyStateTitle,
} from '@ecopages/radiant-ui/empty-state';
import { RuiIconSearch } from '@ecopages/radiant-ui/icons';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type EmptyStateArgs = {
	bordered: boolean;
	title: string;
	description: string;
};

export const meta = {
	args: {
		bordered: false,
		title: 'No projects match your search',
		description: 'Try another word, or clear the filters to see all of them.',
	},
	argTypes: {
		bordered: { control: { type: 'boolean' } },
		title: { control: { type: 'text' } },
		description: { control: { type: 'text' } },
	},
	render: (args) => (
		<RuiEmptyState bordered={args.bordered}>
			<RuiEmptyStateMedia>
				<RuiIconSearch />
			</RuiEmptyStateMedia>
			<RuiEmptyStateTitle>{args.title}</RuiEmptyStateTitle>
			<RuiEmptyStateDescription>{args.description}</RuiEmptyStateDescription>
			<RuiEmptyStateActions>
				<RuiButton variant="outline">Clear filters</RuiButton>
			</RuiEmptyStateActions>
		</RuiEmptyState>
	),
} satisfies DocsMeta<EmptyStateArgs>;

type Story = DocsStory<EmptyStateArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'empty-state/default' } } });
