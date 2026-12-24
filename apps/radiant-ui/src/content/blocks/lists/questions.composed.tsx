import {
	RbQuestion,
	RbQuestionAnswer,
	RbQuestionSummary,
	RbQuestions,
	RbQuestionsIntro,
	RbQuestionsItems,
} from '@ecopages/radiant-blocks/questions';

export const QuestionsComposed = () => (
	<RbQuestions>
		<RbQuestionsIntro title="Before you write" />
		<RbQuestionsItems>
			<RbQuestion open>
				<RbQuestionSummary>Do you repair plastic chairs?</RbQuestionSummary>
				<RbQuestionAnswer>
					<p>No. I tried once.</p>
				</RbQuestionAnswer>
			</RbQuestion>
			<RbQuestion>
				<RbQuestionSummary>Can I watch?</RbQuestionSummary>
				<RbQuestionAnswer>
					<p>On Fridays. Bring your own coffee.</p>
				</RbQuestionAnswer>
			</RbQuestion>
		</RbQuestionsItems>
		<p>
			Still stuck? <a href="#write">Write to me</a>.
		</p>
	</RbQuestions>
);
