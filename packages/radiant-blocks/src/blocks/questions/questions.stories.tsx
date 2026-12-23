import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import './questions.css';
import { RbQuestions } from './questions';

const meta = {
	title: 'Blocks/Questions',
	component: RbQuestions,
	args: {
		title: 'Before you write',
		questions: [
			{
				question: 'Do you repair plastic chairs?',
				answer: <p>No. I tried once. We do not talk about it.</p>,
				open: true,
			},
			{ question: 'How long does it take?', answer: <p>Two weeks, most of which is glue drying.</p> },
			{ question: 'Can I watch?', answer: <p>On Fridays. Bring your own coffee.</p> },
		],
	},
} satisfies Meta<typeof RbQuestions>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Personal: Story = {};

export const Product: Story = {
	args: {
		title: 'Questions studios ask',
		exclusiveName: 'studio-questions',
		questions: [
			{
				question: 'What happens to our bookings if we leave?',
				answer: <p>You download them as a spreadsheet, and we delete our copy after thirty days.</p>,
				id: 'leaving',
			},
			{ question: 'Do members need an account?', answer: <p>No. An email address is enough.</p> },
		],
	},
};
