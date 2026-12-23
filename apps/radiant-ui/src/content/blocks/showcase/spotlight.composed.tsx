import { RuiButton } from '@ecopages/radiant-ui/button';
import {
	RbSpotlight,
	RbSpotlightActions,
	RbSpotlightContent,
	RbSpotlightDetail,
	RbSpotlightDetails,
	RbSpotlightIntro,
	RbSpotlightMedia,
	RbSpotlightQuote,
} from '@ecopages/radiant-blocks/spotlight';
import { Picture } from '../picture';

export const SpotlightComposed = () => (
	<RbSpotlight>
		<RbSpotlightMedia>
			<Picture label="Cover of A Chair Is a Promise" ratio="4 / 5" />
		</RbSpotlightMedia>
		<RbSpotlightContent>
			<RbSpotlightIntro title="A Chair Is a Promise" />
			<RbSpotlightQuote source="Grace, reader">I fixed my kitchen stool on page forty.</RbSpotlightQuote>
			<RbSpotlightDetails>
				<RbSpotlightDetail>192 pages</RbSpotlightDetail>
				<RbSpotlightDetail>22 euro</RbSpotlightDetail>
			</RbSpotlightDetails>
			<RbSpotlightActions>
				<RuiButton href="#order">Order the book</RuiButton>
			</RbSpotlightActions>
		</RbSpotlightContent>
	</RbSpotlight>
);
