import { RuiButton } from '@ecopages/radiant-ui/button';
import { RuiInput } from '@ecopages/radiant-ui/input';
import { RbInvite } from '@ecopages/radiant-blocks/invite';

export const InviteWithAForm = () => (
	<RbInvite
		title="One letter a month"
		description="What I repaired, what I broke, and what I learned from it."
		action={
			<form
				action="#subscribe"
				style="display: flex; flex-wrap: wrap; justify-content: inherit; gap: var(--space-2); inline-size: 26rem; max-inline-size: 100%"
			>
				<RuiInput
					type="email"
					name="email"
					required
					autocomplete="email"
					aria-label="Email address"
					placeholder="you@example.com"
					style="flex: 1 1 14rem; inline-size: auto"
				/>
				<RuiButton type="submit">Subscribe</RuiButton>
			</form>
		}
		tone="plain"
		note="No tracking, and one click to leave."
	/>
);
