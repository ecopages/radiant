import { RuiButton } from '@ecopages/radiant-ui/button';
import { RbInvite } from '@ecopages/radiant-blocks/invite';

export const InviteClosingAPage = () => (
	<RbInvite
		title="Come and get your hands dirty"
		description="The first class is free, and we lend you an apron."
		action={[
			<RuiButton href="#book" size="lg">
				Book a class
			</RuiButton>,
			<RuiButton href="#hours" size="lg" variant="outline">
				See the hours
			</RuiButton>,
		]}
		align="center"
		tone="primary"
	/>
);
