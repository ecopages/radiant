import { RbQuote, RbQuoteSource, RbQuoteText, RbQuotes, RbQuotesItems } from '@ecopages/radiant-blocks/quotes';

export const QuotesComposed = () => (
	<RbQuotes single>
		<RbQuotesItems>
			<RbQuote>
				<RbQuoteText>She gave the chair back and it was still my grandfather's chair.</RbQuoteText>
				<RbQuoteSource role="Owner of one chair">Katherine Osei</RbQuoteSource>
			</RbQuote>
		</RbQuotesItems>
		<p>
			<a href="#chair">See the chair</a>
		</p>
	</RbQuotes>
);
