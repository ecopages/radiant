import { RbQuestions } from '@ecopages/radiant-blocks/questions';

export const QuestionsExample = () => (
	<RbQuestions
		title="Before you write"
		questions={[
			{
				question: 'Do you repair plastic chairs?',
				answer: <p>No. I tried once. We do not talk about it.</p>,
				open: true,
			},
			{ question: 'How long does it take?', answer: <p>Two weeks, most of which is glue drying.</p> },
			{ question: 'Can I watch?', answer: <p>On Fridays. Bring your own coffee.</p> },
		]}
	/>
);
