import { RuiButton } from '@ecopages/radiant-ui/button';
import { RbPlans } from '@ecopages/radiant-blocks/plans';

export const PlansExample = () => (
	<RbPlans
		title="What it costs"
		plans={[
			{
				name: 'Bench',
				price: '0 euro',
				per: 'for ever',
				text: 'For one person and one wheel.',
				includes: ['One wheel', 'Bookings for a week ahead'],
				action: (
					<RuiButton href="#bench" variant="outline">
						Start with Bench
					</RuiButton>
				),
			},
			{
				name: 'Studio',
				price: '29 euro',
				per: 'a month',
				text: 'For a studio with members.',
				badge: 'Most studios',
				includes: ['As many wheels as you have', 'Members and payments', 'Firing reminders'],
				action: <RuiButton href="#studio">Start with Studio</RuiButton>,
			},
		]}
		note="Tax included. Stop whenever you like."
	/>
);
