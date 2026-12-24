import { RbQuotes } from '@ecopages/radiant-blocks/quotes';

export const QuotesSeveralQuotes = () => (
	<RbQuotes
		quotes={[
			{
				text: 'We stopped answering the phone to say "yes, there is a free wheel".',
				source: 'Kiln',
				role: 'Trieste',
			},
			{ text: 'Nobody has lost a bowl since we started labelling firings.', source: 'Terra', role: 'Graz' },
			{ text: 'It took an evening to set up.', source: 'Mud Club', role: 'Ljubljana' },
		]}
		title="From studios that use it"
	/>
);
