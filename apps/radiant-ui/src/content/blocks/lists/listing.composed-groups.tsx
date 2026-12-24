import {
	RbListing,
	RbListingDetails,
	RbListingGroup,
	RbListingGroupTitle,
	RbListingIntro,
	RbListingItem,
	RbListingItems,
	RbListingText,
	RbListingTitle,
} from '@ecopages/radiant-blocks/listing';

export const ListingComposedGroups = () => (
	<RbListing arrangement="compact">
		<RbListingIntro title="Writing" />
		<RbListingGroup>
			<RbListingGroupTitle>2026</RbListingGroupTitle>
			<RbListingItems>
				<RbListingItem>
					<RbListingText>
						<RbListingTitle as="h4" href="#kiln">
							What a kiln teaches about waiting
						</RbListingTitle>
						<RbListingDetails>14 March</RbListingDetails>
					</RbListingText>
				</RbListingItem>
			</RbListingItems>
		</RbListingGroup>
		<RbListingGroup>
			<RbListingGroupTitle>2025</RbListingGroupTitle>
			<RbListingItems>
				<RbListingItem>
					<RbListingText>
						<RbListingTitle as="h4" href="#garden">
							Notes on a small garden
						</RbListingTitle>
						<RbListingDetails>2 October</RbListingDetails>
					</RbListingText>
				</RbListingItem>
			</RbListingItems>
		</RbListingGroup>
	</RbListing>
);
