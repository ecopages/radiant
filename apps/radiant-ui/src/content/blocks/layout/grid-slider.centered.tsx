import { RuiCard, RuiCardContent, RuiCardHeader, RuiCardTitle } from '@ecopages/radiant-ui/card';
import { RbGridSlider } from '@ecopages/radiant-blocks/grid-slider';

export const GridSliderCentered = () => (
	<RbGridSlider
		title="Works with what you use"
		label="Integrations"
		align="center"
		items={[
			<RuiCard>
				<RuiCardHeader>
					<RuiCardTitle as="h3">Calendar</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Bookings appear in yours.</RuiCardContent>
			</RuiCard>,
			<RuiCard>
				<RuiCardHeader>
					<RuiCardTitle as="h3">Email</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Reminders from your address.</RuiCardContent>
			</RuiCard>,
			<RuiCard>
				<RuiCardHeader>
					<RuiCardTitle as="h3">Payments</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardContent>Deposits taken at booking.</RuiCardContent>
			</RuiCard>,
		]}
	/>
);
