import {
	RbQuote,
	RbQuoteName,
	RbQuotePerson,
	RbQuoteRole,
	RbQuoteSource,
	RbQuoteText,
	RbQuotes,
	RbQuotesItems,
} from '@ecopages/radiant-blocks/quotes';

export const QuotesComposed = () => (
	<RbQuotes>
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
		</RbQuotesItems>
		<p>
			<a href="#chair">See the chair</a>
		</p>
	</RbQuotes>
);
