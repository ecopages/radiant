import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiRating } from './rating';

const meta = {
	title: 'Components/Rating',
	component: RuiRating,
	parameters: { radiant: { cssImports: ['./rating.css'] } },
	args: { value: 3.5 },
} satisfies Meta<typeof RuiRating>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Sizes: Story = {
	render: () => (
		<div class="grid gap-inline">
			<RuiRating value={2} size="sm" />
			<RuiRating value={3.5} />
			<RuiRating value={5} size="lg" />
		</div>
	),
};
