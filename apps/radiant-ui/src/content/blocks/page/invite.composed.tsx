import { RuiButton } from '@ecopages/radiant-ui/button';
import { RbInvite, RbInviteAction, RbInviteIntro, RbInviteNote } from '@ecopages/radiant-blocks/invite';

export const InviteComposed = () => (
	<RbInvite>
		<RbInviteIntro title="Have a chair that wobbles?" />
		<p>Two places are left this month.</p>
		<RbInviteAction>
			<RuiButton href="mailto:ada@example.com">Write to me</RuiButton>
		</RbInviteAction>
		<RbInviteNote>I answer within a few days.</RbInviteNote>
	</RbInvite>
);
