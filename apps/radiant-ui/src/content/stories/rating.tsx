import { RuiRating, type RuiRatingSize } from '@ecopages/radiant-ui/rating';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type RatingArgs = { value: number; size: RuiRatingSize };

export const meta = {
	args: { value: 3.5, size: 'md' },
	argTypes: {
		value: { control: { type: 'number' } },
		size: {
			control: { type: 'select' },
			options: ['sm', 'md', 'lg'] as const satisfies readonly RuiRatingSize[],
		},
	},
	render: (args) => <RuiRating value={args.value} size={args.size} />,
} satisfies DocsMeta<RatingArgs>;

type Story = DocsStory<RatingArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'rating/default' } } });
