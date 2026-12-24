import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiAvatar } from '@ecopages/radiant-ui/avatar';
import '@ecopages/radiant-ui/avatar/styles.css';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import './quotes.css';
import {
	RbQuote,
	RbQuoteName,
	RbQuotePerson,
	RbQuoteRole,
	RbQuoteSource,
	RbQuoteText,
	RbQuotes,
	RbQuotesItems,
} from './quotes';

const meta = {
	title: 'Blocks/Quotes',
	component: RbQuotes,
	args: {
		quotes: [
			{
				text: "She gave the chair back and it was still my grandfather's chair. That is the whole trick.",
				source: 'Katherine Osei',
				role: 'Owner of one chair',
				media: <RuiAvatar alt="" fallback="KO" />,
			},
		],
	},
	argTypes: { align: { control: 'inline-radio', options: ['start', 'center'] } },
} satisfies Meta<typeof RbQuotes>;

export default meta;
type Story = StoryObj<typeof meta>;

export const One: Story = {};

export const SideBySide: Story = {
	args: {
		title: 'From studios that use it',
		quotes: [
			{
				text: 'We stopped answering the phone to say "yes, there is a free wheel".',
				source: 'Kiln',
				role: 'Trieste',
			},
			{ text: 'Nobody has lost a bowl since we started labelling firings.', source: 'Terra', role: 'Graz' },
			{ text: 'It took an evening to set up.', source: 'Mud Club', role: 'Ljubljana' },
		],
	},
};

export const Composed: Story = {
	args: {
		quotes: undefined,
		children: [
			<RbQuotesItems>
				<RbQuote>
					<RbQuoteText>She gave the chair back and it was still my grandfather's chair.</RbQuoteText>
					<RbQuoteSource>
						<RbQuotePerson>
							<RbQuoteName>Katherine Osei</RbQuoteName>
							<RbQuoteRole>Owner of one chair</RbQuoteRole>
						</RbQuotePerson>
					</RbQuoteSource>
				</RbQuote>
			</RbQuotesItems>,
			<p>
				<a href="#chair">See the chair</a>
			</p>,
		],
	},
};
