import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiButton } from '@ecopages/radiant-ui/button';
import { RuiInput } from '@ecopages/radiant-ui/input';
import '@ecopages/radiant-ui/card/styles.css';
import '@ecopages/radiant-ui/button/styles.css';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import '@ecopages/radiant-ui/input/styles.css';
import './invite.css';
import { RbInvite, RbInviteAction, RbInviteIntro, RbInviteNote } from './invite';

const meta = {
	title: 'Blocks/Invite',
	component: RbInvite,
	args: {
		title: 'Have a chair that wobbles?',
		description: 'Send me a photo of the joint. I answer within a few days.',
		action: <RuiButton href="mailto:ada@example.com">Write to me</RuiButton>,
	},
	argTypes: {
		align: { control: 'inline-radio', options: ['start', 'center'] },
		tone: { control: 'inline-radio', options: ['plain', 'filled', 'primary'] },
	},
} satisfies Meta<typeof RbInvite>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Contact: Story = {};

export const Subscribe: Story = {
	args: {
		title: 'One letter a month',
		description: 'What I repaired, what I broke, and what I learned from it.',
		tone: 'plain',
		note: 'No tracking, and one click to leave.',
		action: (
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
		),
	},
};

export const ClosingCall: Story = {
	args: {
		title: 'Come and get your hands dirty',
		description: 'The first class is free, and we lend you an apron.',
		align: 'center',
		tone: 'primary',
		action: [
			<RuiButton href="#book" size="lg">
				Book a class
			</RuiButton>,
			<RuiButton href="#hours" size="lg" variant="outline">
				See the hours
			</RuiButton>,
		],
	},
};

export const Composed: Story = {
	args: {
		title: undefined,
		description: undefined,
		action: undefined,
		children: [
			<RbInviteIntro title="Have a chair that wobbles?" />,
			<p>Two places are left this month.</p>,
			<RbInviteAction>
				<RuiButton href="mailto:ada@example.com">Write to me</RuiButton>
			</RbInviteAction>,
			<RbInviteNote>I answer within a few days.</RbInviteNote>,
		],
	},
};
