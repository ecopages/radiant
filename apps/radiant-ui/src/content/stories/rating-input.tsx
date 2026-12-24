import { RuiRatingInput, type RuiRatingInputSize } from '@ecopages/radiant-ui/rating-input';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type RatingInputArgs = { value: number; size: RuiRatingInputSize; disabled: boolean };

export const meta = {
	args: { value: 3, size: 'md', disabled: false },
	argTypes: {
		value: { control: { type: 'number' } },
		size: {
			control: { type: 'select' },
			options: ['sm', 'md', 'lg'] as const satisfies readonly RuiRatingInputSize[],
		},
		disabled: { control: { type: 'boolean' } },
	},
	render: (args) => (
		<RuiRatingInput name="score" label="Score" value={args.value} size={args.size} disabled={args.disabled} />
	),
} satisfies DocsMeta<RatingInputArgs>;

type Story = DocsStory<RatingInputArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'rating-input/default' } } });
