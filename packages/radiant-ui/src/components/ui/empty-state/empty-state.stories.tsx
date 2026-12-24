import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiIconSearch } from '@/lib/icons';
import { RuiButton } from '../button/button';
import {
	RuiEmptyState,
	RuiEmptyStateActions,
	RuiEmptyStateDescription,
	RuiEmptyStateMedia,
	RuiEmptyStateTitle,
} from './empty-state';

const meta = {
	title: 'Components/Empty State',
	component: RuiEmptyState,
	parameters: {
		radiant: { cssImports: ['./empty-state.css', '../button/button.css', '../headline/headline.css'] },
	},
	args: { bordered: false },
	render: (args) => (
		<RuiEmptyState {...args}>
			<RuiEmptyStateMedia>
				<RuiIconSearch />
			</RuiEmptyStateMedia>
			<RuiEmptyStateTitle>No projects match your search</RuiEmptyStateTitle>
			<RuiEmptyStateDescription>
				Try another word, or clear the filters to see all of them.
			</RuiEmptyStateDescription>
			<RuiEmptyStateActions>
				<RuiButton variant="outline">Clear filters</RuiButton>
			</RuiEmptyStateActions>
		</RuiEmptyState>
	),
} satisfies Meta<typeof RuiEmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Bordered: Story = { args: { bordered: true } };
