import {
	RbListing,
	RbListingCard,
	RbListingCardContent,
	RbListingCardHeader,
	RbListingCardMedia,
	RbListingCardTitle,
	RbListingDetails,
	RbListingIntro,
	RbListingItems,
	RbListingSummary,
} from '@ecopages/radiant-blocks/listing';
import { Picture } from '../picture';

export const ListingComposedCards = () => (
	<RbListing arrangement="cards">
		<RbListingIntro title="From the shelf" />
		<RbListingItems>
			<RbListingCard interactive>
				<RbListingCardMedia>
					<Picture label="A cup" />
				</RbListingCardMedia>
				<RbListingCardHeader>
					<RbListingCardTitle href="#cup">Morning cup</RbListingCardTitle>
					<RbListingDetails>28 euro</RbListingDetails>
				</RbListingCardHeader>
				<RbListingCardContent>
					<RbListingSummary>Holds a quarter of a litre.</RbListingSummary>
				</RbListingCardContent>
			</RbListingCard>
			<RbListingCard interactive>
				<RbListingCardHeader>
					<RbListingCardTitle href="#bowl">Serving bowl</RbListingCardTitle>
					<RbListingDetails>64 euro</RbListingDetails>
				</RbListingCardHeader>
				<RbListingCardContent>
					<a href="#care">How to care for it</a>
				</RbListingCardContent>
			</RbListingCard>
		</RbListingItems>
	</RbListing>
);
