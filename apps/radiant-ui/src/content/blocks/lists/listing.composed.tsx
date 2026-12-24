import {
	RbListing,
	RbListingDetails,
	RbListingIntro,
	RbListingItem,
	RbListingItems,
	RbListingMore,
	RbListingSummary,
	RbListingText,
	RbListingTitle,
} from '@ecopages/radiant-blocks/listing';

export const ListingComposed = () => (
	<RbListing>
		<RbListingIntro title="Writing" />
		<RbListingItems>
			<RbListingItem>
				<RbListingText>
					<RbListingTitle href="#kiln">What a kiln teaches about waiting</RbListingTitle>
					<RbListingDetails>14 March 2026</RbListingDetails>
					<p>Read aloud at the spring open studio.</p>
					<RbListingSummary>Opening the door an hour early costs a week of work.</RbListingSummary>
				</RbListingText>
			</RbListingItem>
			<RbListingItem>
				<RbListingText>
					<RbListingTitle href="#chair">Repairing a wooden chair</RbListingTitle>
					<RbListingDetails>30 January 2026</RbListingDetails>
				</RbListingText>
			</RbListingItem>
		</RbListingItems>
		<RbListingMore>
			<a href="#all">All posts</a>
		</RbListingMore>
	</RbListing>
);
