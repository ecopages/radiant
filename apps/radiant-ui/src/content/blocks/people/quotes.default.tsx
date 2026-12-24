import { RuiAvatar } from '@ecopages/radiant-ui/avatar';
import { RbQuotes } from '@ecopages/radiant-blocks/quotes';

export const QuotesExample = () => (
	<RbQuotes
		quotes={[
			{
				text: "She gave the chair back and it was still my grandfather's chair. That is the whole trick.",
				source: 'Katherine Osei',
				role: 'Owner of one chair',
				media: <RuiAvatar alt="" fallback="KO" />,
			},
		]}
	/>
);
