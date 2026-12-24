import { RbQuestions } from '@ecopages/radiant-blocks/questions';

export const QuestionsOneOpenAtATime = () => (
	<RbQuestions
		title="Questions studios ask"
		questions={[
			{
				question: 'What happens to our bookings if we leave?',
				answer: <p>You download them as a spreadsheet, and we delete our copy after thirty days.</p>,
				id: 'leaving',
			},
			{ question: 'Do members need an account?', answer: <p>No. An email address is enough.</p> },
		]}
		exclusiveName="studio-questions"
	/>
);
