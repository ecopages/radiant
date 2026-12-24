import { RuiButton } from '@ecopages/radiant-ui/button';
import { RbInvite } from '@ecopages/radiant-blocks/invite';

export const InviteExample = () => (
	<RbInvite
		title="Have a chair that wobbles?"
		description="Send me a photo of the joint. I answer within a few days."
		action={<RuiButton href="mailto:ada@example.com">Write to me</RuiButton>}
	/>
);
