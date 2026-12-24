import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiButton } from '@ecopages/radiant-ui/button';
import '@ecopages/radiant-ui/alert/styles.css';
import '@ecopages/radiant-ui/button/styles.css';
import '@ecopages/radiant-ui/field/styles.css';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import '@ecopages/radiant-ui/input/styles.css';
import '@ecopages/radiant-ui/label/styles.css';
import '@ecopages/radiant-ui/textarea/styles.css';
import './contact.css';
import { RbContact, RbContactActions, RbContactField, RbContactForm, RbContactIntro, RbContactNote } from './contact';

const meta = {
	title: 'Blocks/Contact',
	component: RbContact,
	args: {
		title: 'Write to the studio',
		description: 'Questions about a class, a commission or a visit.',
		action: '#send',
		nameLabel: 'Name',
		emailLabel: 'Email',
		messageLabel: 'Message',
		submitLabel: 'Send message',
		note: 'We answer within a few days.',
	},
	argTypes: { align: { control: 'inline-radio', options: ['start', 'center'] } },
} satisfies Meta<typeof RbContact>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Plain: Story = {};

export const BookingARepair: Story = {
	args: {
		id: 'repair',
		title: 'Book a repair',
		description: undefined,
		align: 'center',
		messageLabel: 'What is broken?',
		submitLabel: 'Ask for a time',
		status: 'Your message was sent. Thank you.',
		fields: (
			<RbContactField id="repair-phone" name="phone" type="tel" label="Phone (optional)" autocomplete="tel" />
		),
		note: undefined,
	},
};

export const Refused: Story = {
	args: {
		error: 'Your message was not sent. Check the address.',
		values: { name: 'Sam', email: 'sam@example', message: 'Is the Thursday class still open?' },
		errors: { email: 'That address is missing its ending.' },
		note: undefined,
	},
};

export const Composed: Story = {
	args: {
		title: undefined,
		description: undefined,
		action: undefined,
		nameLabel: undefined,
		emailLabel: undefined,
		messageLabel: undefined,
		submitLabel: undefined,
		note: undefined,
		children: [
			<RbContactIntro title="Join the list" />,
			<RbContactForm action="#join">
				<RbContactField id="join-email" name="email" type="email" label="Email" autocomplete="email" required />
				<RbContactField
					id="join-reason"
					name="reason"
					label="What would you like to make?"
					hint="A line is enough."
					multiline
				/>
				<RbContactNote>One letter a month.</RbContactNote>
				<RbContactActions>
					<RuiButton type="submit">Join</RuiButton>
				</RbContactActions>
			</RbContactForm>,
		],
	},
};
